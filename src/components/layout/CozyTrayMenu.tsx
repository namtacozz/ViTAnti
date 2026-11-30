import { useEffect } from 'react';
import { ExternalLink, Power, RefreshCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { ipc } from '@/ipc/manager';
import {
  useCloudAccounts,
  useForcePollCloudMonitor,
} from '@/modules/cloud-account/hooks/useCloudAccounts';
import { getGeminiQuotaSummary } from '@/modules/cloud-account/utils/manual-account-recommendation';

export function CozyTrayMenu() {
  const { t } = useTranslation();
  const { data: accounts, refetch } = useCloudAccounts(false);
  const forcePoll = useForcePollCloudMonitor();

  useEffect(() => {
    const onFocus = () => {
      refetch();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refetch]);

  const activeAccount =
    accounts?.find((acc) => acc.is_active_agy) ??
    accounts?.find((acc) => acc.is_active_classic) ??
    accounts?.find((acc) => acc.is_active_ide) ??
    accounts?.find((acc) => acc.is_active) ??
    null;
  const geminiQuota = activeAccount ? getGeminiQuotaSummary(activeAccount) : null;

  return (
    <div className="bg-transparent p-1.5 select-none">
      <div className="border-border bg-card text-card-foreground flex flex-col gap-2.5 rounded-[18px] border-[2.5px] p-2.5">
        {/* Current Active Account Only */}
        <div className="bg-band border-line-soft rounded-[12px] border-2 px-2.5 py-2">
          {activeAccount ? (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                {activeAccount.avatar_url ? (
                  <img
                    src={activeAccount.avatar_url}
                    alt={activeAccount.name || ''}
                    className="border-border h-8 w-8 shrink-0 rounded-full border-2 object-cover"
                  />
                ) : (
                  <div className="border-border bg-primary text-primary-foreground flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-extrabold">
                    {activeAccount.name?.[0]?.toUpperCase() || 'A'}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold">
                    {activeAccount.name || activeAccount.email}
                  </div>
                  <div className="text-muted-foreground truncate text-[11px]">
                    {activeAccount.email}
                  </div>
                </div>
              </div>
              <div className="bg-card/80 border-line-soft flex items-center justify-between rounded-[9px] border px-2 py-1 text-[11px] font-semibold tabular-nums">
                <span>Gemini</span>
                <span>
                  5h:{' '}
                  {geminiQuota?.fiveHour !== null && geminiQuota?.fiveHour !== undefined
                    ? `${geminiQuota.fiveHour}%`
                    : '--'}{' '}
                  · W:{' '}
                  {geminiQuota?.weekly !== null && geminiQuota?.weekly !== undefined
                    ? `${geminiQuota.weekly}%`
                    : '--'}
                </span>
              </div>
            </div>
          ) : (
            <div className="text-muted-foreground py-1 text-center text-xs font-semibold">
              {t('cloud.list.noAccounts')}
            </div>
          )}
        </div>

        {/* 3 Icon-Only Buttons Horizontally */}
        <div className="grid grid-cols-3 gap-2">
          <Button
            type="button"
            size="sm"
            className="w-full"
            title={t('cozy.openApp')}
            aria-label={t('cozy.openApp')}
            onClick={() => ipc.client.window.showMainWindow()}
          >
            <ExternalLink className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full"
            title={t('cloud.checkQuota')}
            aria-label={t('cloud.checkQuota')}
            disabled={forcePoll.isPending}
            onClick={() => forcePoll.mutate()}
          >
            <RefreshCcw className={`h-4 w-4 ${forcePoll.isPending ? 'animate-spin' : ''}`} />
          </Button>

          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="w-full"
            title={t('cozy.quitApp')}
            aria-label={t('cozy.quitApp')}
            onClick={() => ipc.client.window.quitApp()}
          >
            <Power className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
