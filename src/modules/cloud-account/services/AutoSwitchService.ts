import { z } from 'zod';
import { CloudAccountRepo } from '@/modules/cloud-account/persistence/cloudHandler';
import { isAccountOAuthRecoveryBlocked } from '@/modules/cloud-account/persistence/oauth-recovery-service';
import { CloudAccountSettingsStore } from '@/modules/cloud-account/persistence/cloud-account-settings-store';
import type { CloudAccount } from '@/modules/cloud-account/types';
import { switchCloudAccountCore } from './cloud-account-switch.service';
import { logger } from '@/shared/logging/logger';
import type { AntigravityAppTarget } from '@/shared/platform/antigravityAppTarget';
import {
  applyQuotaLowerBound,
  collectQuotaGroupBucketPercentages,
  getMinimumQuotaPercentage,
} from '@/modules/cloud-account/utils/quota-groups';
import { isGeminiQuotaGroup } from '@/modules/cloud-account/utils/minimal-mode-preference';

interface AccountSelectionScore {
  priorityScore: number | null;
  fallbackScore: number;
}

type QuotaModelEntry = [string, NonNullable<CloudAccount['quota']>['models'][string]];

const BooleanSettingSchema = z.boolean();
const AUTO_SWITCH_DEPLETION_THRESHOLD_PERCENT = 5;

export class AutoSwitchService {
  private static effects = {
    switchAccount: (accountId: string, target?: AntigravityAppTarget) =>
      switchCloudAccountCore(accountId, target, { presentationReason: 'auto' }),
    onSwitched: (_accountId: string, _email: string, _target?: AntigravityAppTarget): void => {},
  };
  static configureEffects(effects: {
    switchAccount(accountId: string, target?: AntigravityAppTarget): Promise<void>;
    onSwitched(accountId: string, email: string, target?: AntigravityAppTarget): void;
  }): void {
    this.effects = effects;
  }
  /**
   * Finds the best cloud account to switch to.
   * Criteria:
   * 1. Not the current account (unless it's the only one).
   * 2. Status is 'active'.
   * 3. Has quota > 5% in the best available model of every enabled quota group.
   * 4. Sorted by priority models quota first, falling back to enabled models.
   */
  static async findBestAccount(currentAccountId: string): Promise<CloudAccount | null> {
    const accounts = await CloudAccountRepo.getAccounts();

    // Filter potential candidates
    const candidates = accounts.filter((acc) => {
      if (isAccountOAuthRecoveryBlocked(acc.id)) {
        return false;
      }
      if (acc.id === currentAccountId) return false;
      if (acc.status !== 'active') return false; // Rate limited or expired accounts are skipped
      if (!acc.quota) return false; // No quota data means risky

      return !this.isAccountDepleted(acc);
    });

    if (candidates.length === 0) return null;

    const rankedCandidates = candidates.map((account, index) => ({
      account,
      index,
      score: this.calculateAccountScore(account),
    }));

    // Preserve the repository order when all configured scoring inputs tie.
    rankedCandidates.sort((a, b) => {
      const scoreA = a.score;
      const scoreB = b.score;

      if (scoreA.priorityScore !== null || scoreB.priorityScore !== null) {
        if (scoreA.priorityScore === null) return 1;
        if (scoreB.priorityScore === null) return -1;
        if (scoreA.priorityScore !== scoreB.priorityScore) {
          return scoreB.priorityScore - scoreA.priorityScore;
        }
      }

      const fallbackDifference = scoreB.fallbackScore - scoreA.fallbackScore;
      return fallbackDifference !== 0 ? fallbackDifference : a.index - b.index;
    });

    return rankedCandidates[0].account;
  }

  private static isGeminiModelId(modelId: string): boolean {
    const normalizedModelId = modelId.replace(/^models\//i, '').trim().toLowerCase();
    return normalizedModelId.includes('gemini');
  }

  private static calculateAccountScore(account: CloudAccount): AccountSelectionScore {
    if (!account.quota) {
      return { priorityScore: null, fallbackScore: 0 };
    }

    const geminiEntries = Object.entries(account.quota.models || {}).filter(([modelId]) =>
      this.isGeminiModelId(modelId),
    ) as QuotaModelEntry[];

    const modelScore =
      geminiEntries.length > 0
        ? geminiEntries.reduce((total, [, model]) => total + model.percentage, 0) /
          geminiEntries.length
        : null;

    const geminiGroupPercentages = collectQuotaGroupBucketPercentages(
      account.quota.quota_groups?.filter((group) => isGeminiQuotaGroup(group)),
    );
    const groupScore = getMinimumQuotaPercentage(geminiGroupPercentages);
    const combinedScore = applyQuotaLowerBound(modelScore, groupScore) ?? 0;

    return { priorityScore: combinedScore, fallbackScore: combinedScore };
  }

  /**
   * Triggered by Monitor Service or UI.
   * Checks if we need to switch from the current account.
   */
  static async checkAndSwitchIfNeeded(
    appTarget?: AntigravityAppTarget | undefined,
  ): Promise<boolean> {
    const enabled = CloudAccountSettingsStore.getSetting(
      'auto_switch_enabled',
      false,
      BooleanSettingSchema,
    );
    if (!enabled) return false;

    // Get current active account for the target
    const accounts = await CloudAccountRepo.getAccounts();
    const activeAccountId = CloudAccountSettingsStore.getActiveAccountIdForTarget(appTarget);
    const targetAccount = activeAccountId
      ? accounts.find((account) => account.id === activeAccountId)
      : undefined;

    if (activeAccountId && !targetAccount) {
      logger.warn(
        `AutoSwitch: Active account ${activeAccountId} for target ${appTarget ?? 'default'} no longer exists; falling back to the global active account.`,
      );
    }

    const currentAccount = targetAccount ?? accounts.find((account) => account.is_active);

    // If no active account, maybe we should pick one?
    if (!currentAccount) return false;

    // Check if current is depleted
    const isDepleted = this.isAccountDepleted(currentAccount);

    if (isDepleted || currentAccount.status === 'rate_limited') {
      logger.info(
        `AutoSwitch: Current account ${currentAccount.email} is depleted or rate limited.`,
      );

      const nextAccount = await this.findBestAccount(currentAccount.id);
      if (nextAccount) {
        logger.info(`AutoSwitch: Switching to ${nextAccount.email}...`);

        // Perform the switch
        await this.effects.switchAccount(nextAccount.id, appTarget);

        // Show Desktop Notification to alert the user of the switch
        try {
          this.effects.onSwitched(nextAccount.id, nextAccount.email, appTarget);
        } catch (err) {
          logger.error('Failed to show auto-switch desktop notification', err);
        }

        return true;
      } else {
        logger.warn('AutoSwitch: No healthy accounts available to switch to.');
      }
    }

    return false;
  }

  static isAccountDepleted(account: CloudAccount): boolean {
    if (!account.quota) return false;

    const geminiQuotaGroups = (account.quota.quota_groups || []).filter((group) =>
      isGeminiQuotaGroup(group),
    );
    if (geminiQuotaGroups.length > 0) {
      return geminiQuotaGroups.some((group) =>
        group.buckets.some(
          (bucket) =>
            Math.round(bucket.remaining_fraction * 100) <= AUTO_SWITCH_DEPLETION_THRESHOLD_PERCENT,
        ),
      );
    }

    const geminiModels = Object.entries(account.quota.models || {}).filter(([modelId]) =>
      this.isGeminiModelId(modelId),
    );
    if (geminiModels.length === 0) {
      return false;
    }

    const maxGeminiPercentage = geminiModels.reduce(
      (max, [, model]) => Math.max(max, model.percentage),
      0,
    );
    return maxGeminiPercentage <= AUTO_SWITCH_DEPLETION_THRESHOLD_PERCENT;
  }
}
