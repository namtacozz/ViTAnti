import type { CloudAccountView } from '@/modules/cloud-account/services/cloud-account-view';
import {
  isWeeklyQuotaBucket,
  selectWeeklyQuotaItems,
} from '@/modules/cloud-account/utils/quota-groups';
import type { AntigravityAppTarget } from '@/shared/platform/antigravityAppTarget';

export interface ManualAccountRecommendation {
  family: 'gemini' | 'claude';
  fiveHourPercentage: number;
  targets: AntigravityAppTarget[];
}

export type ManualAccountRecommendations = ReadonlyMap<
  string,
  readonly ManualAccountRecommendation[]
>;

const GROUP_MATCHERS: Record<'gemini' | 'claude', readonly string[]> = {
  gemini: ['gemini'],
  claude: ['claude', 'gpt', '3p'],
};

export function getAccountFiveHourScore(account: CloudAccountView): number {
  const { fiveHour } = getGeminiQuotaSummary(account);
  return fiveHour ?? -1;
}

function getAccountWeeklyScore(account: CloudAccountView): number {
  const { weekly } = getGeminiQuotaSummary(account);
  return weekly ?? -1;
}

export function getGeminiQuotaSummary(account: CloudAccountView): {
  fiveHour: number | null;
  weekly: number | null;
} {
  const groups = account.quota?.quota_groups;
  if (!groups || groups.length === 0) {
    return { fiveHour: null, weekly: null };
  }

  const geminiGroups = groups.filter((group) =>
    group.display_name.toLowerCase().includes('gemini'),
  );
  const fiveHourBuckets = geminiGroups
    .flatMap((group) => group.buckets)
    .filter((bucket) => !isWeeklyQuotaBucket(bucket))
    .map((bucket) => Math.round(bucket.remaining_fraction * 100));
  const fiveHour = fiveHourBuckets.length > 0 ? Math.min(...fiveHourBuckets) : null;

  const [weeklyItem] = selectWeeklyQuotaItems(groups, GROUP_MATCHERS.gemini);
  const weekly = weeklyItem ? weeklyItem.percentage : null;

  return { fiveHour, weekly };
}

/**
 * Sort accounts by:
 * 1. Highest 5h quota
 * 2. Highest weekly quota (tie-breaker)
 * 3. Existing list order (tie-breaker)
 */
export function sortAccountsByQuotaPriority(
  accounts: readonly CloudAccountView[],
): CloudAccountView[] {
  return accounts
    .map((account, index) => ({
      account,
      index,
      fiveHour: getAccountFiveHourScore(account),
      weekly: getAccountWeeklyScore(account),
    }))
    .sort((a, b) => b.fiveHour - a.fiveHour || b.weekly - a.weekly || a.index - b.index)
    .map((item) => item.account);
}

/**
 * Recommend exactly 1 account with the highest 5h quota,
 * falling back to highest weekly quota, then top position in the list.
 */
export function getManualAccountRecommendations(
  accounts: readonly CloudAccountView[],
): ManualAccountRecommendations {
  const recommendations = new Map<string, readonly ManualAccountRecommendation[]>();
  const ordered = sortAccountsByQuotaPriority(accounts);

  const best =
    ordered.find((account) => {
      if (account.status === 'expired' || account.status_reason === 'service_disabled') {
        return false;
      }
      return getAccountFiveHourScore(account) > 0;
    }) ??
    ordered.find((account) => {
      if (account.status_reason === 'service_disabled') {
        return false;
      }
      return getAccountFiveHourScore(account) > 0;
    });

  if (best) {
    recommendations.set(best.id, [
      {
        family: 'gemini',
        fiveHourPercentage: getAccountFiveHourScore(best),
        targets: ['classic'],
      },
    ]);
  }

  return recommendations;
}
