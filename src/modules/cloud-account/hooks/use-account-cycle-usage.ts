import { useMemo } from 'react';
import type { CloudQuotaGroup } from '@/modules/cloud-account/types';
import {
  buildCurrentCycleUsageRequests,
  type CurrentCycleUsageRequest,
} from '@/modules/cloud-account/utils/current-cycle-usage';
import { useQuotaResetClock } from './use-quota-reset-clock';

export interface CurrentCycleUsageResult {
  totalTokens: number;
  cachedTokens: number;
  countedRequests: number;
  ambiguousRequests: number;
  missingUsageRequests: number;
  missingCachedRequests: number;
  accountIdentity: 'verified-google-account' | 'current-account-only';
}

export interface CurrentCycleUsageEntry {
  request: CurrentCycleUsageRequest;
  result?: CurrentCycleUsageResult;
  failed: boolean;
}

export function useAccountCycleUsage(_accountId: string, groups: CloudQuotaGroup[] | undefined) {
  const now = useQuotaResetClock(
    (groups ?? []).flatMap((group) => group.buckets.map((bucket) => bucket.reset_time)),
  );
  const requests = useMemo(() => buildCurrentCycleUsageRequests(groups, now), [groups, now]);

  return {
    requests,
    entries: [] as CurrentCycleUsageEntry[],
    isLoading: false,
  };
}
