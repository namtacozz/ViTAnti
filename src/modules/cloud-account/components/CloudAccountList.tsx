import { AccountSelectionProvider } from '../stores/AccountSelectionProvider';
import {
  useCloudAccounts,
  useWeeklyWarmupConfig,
  useRefreshQuota,
  useDeleteCloudAccount,
  useSwitchCloudAccount,
  useForcePollCloudMonitor,
} from '@/modules/cloud-account/hooks/useCloudAccounts';
import type { AntigravityAppTarget } from '@/shared/platform/antigravityAppTarget';
import { useToast } from '@/components/ui/use-toast';
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { getLocalizedErrorMessage } from '@/shared/utils/errorMessages';
import { readFinalizedOperationDiagnostic } from '@/shared/observability/operationDiagnostic';
import { useAppConfig } from '@/modules/config/hooks/useAppConfig';
import { isNumber } from 'lodash-es';
import { formatAiCreditsAmount } from '@/modules/cloud-account/utils/quota-display';
import { ACCOUNT_TIER_UNKNOWN_KEY } from '@/modules/cloud-account/utils/account-tier-filter';
import { readCloudAccountSwitchErrorCode } from '@/modules/cloud-account/services/cloud-account-switch.schema';
import { useCloudAccountListView } from '@/modules/cloud-account/hooks/useCloudAccountListView';
import type { GridLayout } from '@/modules/cloud-account/components/CloudAccountList.constants';
import { CloudAccountGrid } from '@/modules/cloud-account/components/CloudAccountGrid';
import {
  CloudAccountLoadError,
  CloudAccountLoadingState,
} from '@/modules/cloud-account/components/CloudAccountListFallbacks';
import { CloudAccountToolbar } from '@/modules/cloud-account/components/CloudAccountToolbar';
import { QuotaAlertCozyPopup } from '@/modules/cloud-account/components/QuotaAlertCozyPopup';
import { DEFAULT_QUOTA_GROUP_VISIBILITY } from '@/modules/cloud-account/utils/quota-group-visibility';

export function CloudAccountList() {
  return (
    <AccountSelectionProvider>
      <CloudAccountListContent />
    </AccountSelectionProvider>
  );
}

function CloudAccountListContent() {
  const { t } = useTranslation();
  const { data: warmupConfig } = useWeeklyWarmupConfig();
  const {
    data: accounts,
    isLoading,
    isError,
    error,
    errorUpdatedAt,
    refetch,
  } = useCloudAccounts(warmupConfig?.enabled ? 60_000 : false);
  const { config, saveConfig } = useAppConfig();
  const refreshMutation = useRefreshQuota(accounts);
  const deleteMutation = useDeleteCloudAccount();
  const switchMutation = useSwitchCloudAccount();
  const forcePollMutation = useForcePollCloudMonitor();

  const { toast } = useToast();
  const lastLoadErrorToastAtRef = useRef<number>(0);
  const [sortRevision, setSortRevision] = useState(0);

  const rawLayout = config?.grid_layout as string | undefined;
  const gridLayout: GridLayout =
    rawLayout === '2-col' || rawLayout === '3-col' ? rawLayout : 'auto';

  const updateGridLayout = async (layout: GridLayout) => {
    if (config) {
      await saveConfig({ ...config, grid_layout: layout });
    }
  };

  const {
    sortedAccounts,
    recommendationsByAccount,
    tierOptions,
    effectiveSelectedTierKeys,
    effectiveSelectedTierKeySet,
    hasActiveTierFilter,
  } = useCloudAccountListView(accounts, config, sortRevision);

  const getTierOptionLabel = useCallback(
    (key: string, label: string) => {
      if (key === ACCOUNT_TIER_UNKNOWN_KEY) {
        return t('cloud.tierFilter.unknown');
      }

      return label;
    },
    [t],
  );

  const tierFilterButtonLabel = useMemo(() => {
    if (!hasActiveTierFilter) {
      return t('cloud.tierFilter.all');
    }

    if (effectiveSelectedTierKeys.length === 1) {
      const selectedOption = tierOptions.find(
        (option) => option.key === effectiveSelectedTierKeys[0],
      );
      return selectedOption
        ? getTierOptionLabel(selectedOption.key, selectedOption.label)
        : t('cloud.tierFilter.all');
    }

    return t('cloud.tierFilter.selectedCount', { count: effectiveSelectedTierKeys.length });
  }, [effectiveSelectedTierKeys, getTierOptionLabel, hasActiveTierFilter, t, tierOptions]);

  useEffect(() => {
    if (!isError || !errorUpdatedAt || errorUpdatedAt === lastLoadErrorToastAtRef.current) {
      return;
    }

    toast({
      error,
      title: t('cloud.error.loadFailed'),
      description: getLocalizedErrorMessage(error, t),
      variant: 'destructive',
    });
    lastLoadErrorToastAtRef.current = errorUpdatedAt;
  }, [error, errorUpdatedAt, isError, t, toast]);

  const handleRefresh = (id: string) => {
    refreshMutation.mutate(
      { accountId: id },
      {
        onSuccess: (updatedAccount) => {
          const credits = updatedAccount.quota?.ai_credits?.credits;
          if (isNumber(credits)) {
            toast({
              title: t('cloud.toast.quotaRefreshed'),
              variant: 'success',
              description: t('cloud.toast.refreshCreditsAvailable', {
                amount: formatAiCreditsAmount(credits),
              }),
            });
            return;
          }

          toast({
            title: t('cloud.toast.quotaRefreshed'),
            variant: 'success',
            description: t('cloud.toast.refreshCreditsUnavailable'),
          });
        },
        onError: (err) =>
          toast({
            error: err,
            title: t('cloud.toast.refreshFailed'),
            description: getLocalizedErrorMessage(err, t),
            variant: 'destructive',
          }),
      },
    );
  };

  const handleSwitch = (id: string, appTarget?: AntigravityAppTarget) => {
    switchMutation.mutate(
      { accountId: id, appTarget },
      {
        onSuccess: () =>
          toast({
            title: t('cloud.toast.switched.title'),
            variant: 'success',
            description: t('cloud.toast.switched.description'),
          }),
        onError: (err) => {
          const switchCode = readCloudAccountSwitchErrorCode(err) ?? 'switch-failed';
          toast({
            error: err,
            title: t('cloud.toast.switchFailed'),
            description: readFinalizedOperationDiagnostic(err)
              ? getLocalizedErrorMessage(err, t)
              : t(`cloud.toast.switchFailureCodes.${switchCode}`),
            variant: 'destructive',
          });
        },
      },
    );
  };

  const handleDelete = (id: string) => {
    if (confirm(t('cloud.toast.deleteConfirm'))) {
      deleteMutation.mutate(
        { accountId: id },
        {
          onSuccess: () => {
            toast({ title: t('cloud.toast.deleted'), variant: 'success' });
          },
          onError: (err) =>
            toast({ error: err, title: t('cloud.toast.deleteFailed'), variant: 'destructive' }),
        },
      );
    }
  };

  const handleForcePoll = () => {
    if (forcePollMutation.isPending) return;
    forcePollMutation.mutate(undefined, {
      onSuccess: () => toast({ title: t('cloud.toast.pollComplete'), variant: 'success' }),
      onError: (err) =>
        toast({
          error: err,
          title: t('cloud.toast.pollFailed'),
          description: getLocalizedErrorMessage(err, t),
          variant: 'destructive',
        }),
    });
  };

  const toggleTierFilter = async (tierKey: string, checked: boolean) => {
    if (!config) {
      return;
    }

    const nextSelectedKeys = new Set(effectiveSelectedTierKeys);
    if (checked) {
      nextSelectedKeys.add(tierKey);
    } else {
      nextSelectedKeys.delete(tierKey);
    }

    await saveConfig({
      ...config,
      account_tier_filter: Array.from(nextSelectedKeys),
    });
  };

  const resetTierFilter = async () => {
    if (!config) {
      return;
    }

    await saveConfig({
      ...config,
      account_tier_filter: [],
    });
  };

  const handleSort = () => {
    setSortRevision((prev) => prev + 1);
    refetch();
  };

  const handleToggleQuotaAlert = async (enabled: boolean) => {
    if (!config) {
      return;
    }
    await saveConfig({
      ...config,
      quota_alert_enabled: enabled,
    });
  };

  if (isLoading) {
    return <CloudAccountLoadingState />;
  }

  if (isError) {
    return <CloudAccountLoadError error={error} onRetry={() => refetch()} />;
  }

  const refreshingAccountId = refreshMutation.isPending
    ? refreshMutation.variables?.accountId
    : undefined;
  const deletingAccountId = deleteMutation.isPending
    ? deleteMutation.variables?.accountId
    : undefined;
  const switchingAccountId = switchMutation.isPending
    ? switchMutation.variables?.accountId
    : undefined;
  const switchingTarget = switchMutation.isPending
    ? switchMutation.variables?.appTarget
    : undefined;

  return (
    <div data-slot="cloud-account-list" className="flex h-full flex-col overflow-hidden">
      <h1 className="sr-only">{t('cloud.title')}</h1>

      <CloudAccountToolbar
        isForcePollPending={forcePollMutation.isPending}
        quotaAlertEnabled={Boolean(config?.quota_alert_enabled)}
        tierOptions={tierOptions}
        effectiveSelectedTierKeySet={effectiveSelectedTierKeySet}
        hasActiveTierFilter={hasActiveTierFilter}
        tierFilterButtonLabel={tierFilterButtonLabel}
        gridLayout={gridLayout}
        getTierOptionLabel={getTierOptionLabel}
        onForcePoll={handleForcePoll}
        onToggleQuotaAlert={(enabled) => {
          handleToggleQuotaAlert(enabled);
        }}
        onResetTierFilter={() => {
          resetTierFilter();
        }}
        onToggleTierFilter={(tierKey, checked) => {
          toggleTierFilter(tierKey, checked);
        }}
        onSort={handleSort}
        onUpdateGridLayout={(layout) => {
          updateGridLayout(layout);
        }}
      />

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <CloudAccountGrid
          accounts={sortedAccounts}
          sourceAccountCount={accounts?.length ?? 0}
          gridLayout={gridLayout}
          quotaWindow="both"
          quotaGroupVisibility={DEFAULT_QUOTA_GROUP_VISIBILITY}
          isMinimalMode={false}
          recommendationsByAccount={recommendationsByAccount}
          hasActiveTierFilter={hasActiveTierFilter}
          refreshingAccountId={refreshingAccountId}
          deletingAccountId={deletingAccountId}
          switchingAccountId={switchingAccountId}
          switchingTarget={switchingTarget}
          onRefresh={handleRefresh}
          onDelete={handleDelete}
          onSwitch={handleSwitch}
          onManageIdentity={() => {}}
          onResetTierFilter={() => {
            resetTierFilter();
          }}
        />
      </div>

      <QuotaAlertCozyPopup
        accounts={accounts}
        enabled={Boolean(config?.quota_alert_enabled)}
      />
    </div>
  );
}
