import { useMemo } from 'react';
import type { CloudAccountView } from '@/modules/cloud-account/services/cloud-account-view';
import type { AppConfig } from '@/modules/config/types';
import {
  buildAccountTierOptions,
  getAccountTierKey,
  getEffectiveSelectedTierKeys,
  type AccountTierOption,
} from '@/modules/cloud-account/utils/account-tier-filter';
import {
  getManualAccountRecommendations,
  sortAccountsByQuotaPriority,
  type ManualAccountRecommendations,
} from '@/modules/cloud-account/utils/manual-account-recommendation';

const EMPTY_ACCOUNTS: CloudAccountView[] = [];
const EMPTY_SELECTED_TIER_KEYS: string[] = [];

export interface CloudAccountListView {
  sortedAccounts: CloudAccountView[];
  recommendationsByAccount: ManualAccountRecommendations;
  tierOptions: AccountTierOption[];
  effectiveSelectedTierKeys: string[];
  effectiveSelectedTierKeySet: Set<string>;
  hasActiveTierFilter: boolean;
  visibleAccountIds: string[];
}

export function useCloudAccountListView(
  accounts: CloudAccountView[] | undefined,
  config: Pick<AppConfig, 'account_tier_filter'> | undefined,
  sortRevision = 0,
): CloudAccountListView {
  const sourceAccounts = accounts ?? EMPTY_ACCOUNTS;
  const selectedTierKeys = config?.account_tier_filter ?? EMPTY_SELECTED_TIER_KEYS;

  const tierOptions = useMemo(() => buildAccountTierOptions(sourceAccounts), [sourceAccounts]);
  const effectiveSelectedTierKeys = useMemo(
    () => getEffectiveSelectedTierKeys(selectedTierKeys, tierOptions),
    [selectedTierKeys, tierOptions],
  );
  const effectiveSelectedTierKeySet = useMemo(
    () => new Set(effectiveSelectedTierKeys),
    [effectiveSelectedTierKeys],
  );

  const sortedAccounts = useMemo(() => {
    void sortRevision;
    const filtered =
      effectiveSelectedTierKeySet.size === 0
        ? sourceAccounts
        : sourceAccounts.filter((account) =>
            effectiveSelectedTierKeySet.has(getAccountTierKey(account)),
          );
    return sortAccountsByQuotaPriority(filtered);
  }, [effectiveSelectedTierKeySet, sourceAccounts, sortRevision]);

  const recommendationsByAccount = useMemo(
    () => getManualAccountRecommendations(sortedAccounts),
    [sortedAccounts],
  );

  const visibleAccountIds = useMemo(
    () => sortedAccounts.map((account) => account.id),
    [sortedAccounts],
  );

  return {
    sortedAccounts,
    recommendationsByAccount,
    tierOptions,
    effectiveSelectedTierKeys,
    effectiveSelectedTierKeySet,
    hasActiveTierFilter: effectiveSelectedTierKeys.length > 0,
    visibleAccountIds,
  };
}
