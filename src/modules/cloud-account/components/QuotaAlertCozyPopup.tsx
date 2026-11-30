import { useState } from 'react';
import { BellRing } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { CloudAccountView } from '@/modules/cloud-account/services/cloud-account-view';
import {
  getAccountFiveHourScore,
  getGeminiQuotaSummary,
  sortAccountsByQuotaPriority,
} from '@/modules/cloud-account/utils/manual-account-recommendation';

interface QuotaAlertCozyPopupProps {
  accounts: readonly CloudAccountView[] | undefined;
  enabled: boolean;
}

const LOW_QUOTA_THRESHOLD = 5;

export function QuotaAlertCozyPopup({ accounts, enabled }: QuotaAlertCozyPopupProps) {
  const { t } = useTranslation();
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);

  if (!enabled || !accounts || accounts.length === 0) {
    return null;
  }

  const activeAccount =
    accounts.find((account) => account.is_active_classic) ??
    accounts.find((account) => account.is_active_ide) ??
    accounts.find((account) => account.is_active);
  if (!activeAccount) {
    return null;
  }

  const activeFiveHour = getAccountFiveHourScore(activeAccount);
  if (activeFiveHour < 0 || activeFiveHour >= LOW_QUOTA_THRESHOLD) {
    return null;
  }

  const candidates = sortAccountsByQuotaPriority(
    accounts.filter((account) => account.id !== activeAccount.id),
  );
  const nextAccount = candidates.find(
    (account) =>
      account.status !== 'expired' &&
      account.status_reason !== 'service_disabled' &&
      getAccountFiveHourScore(account) > 0,
  );

  if (!nextAccount) {
    return null;
  }

  const alertKey = `${activeAccount.id}:${nextAccount.id}`;
  if (dismissedKey === alertKey) {
    return null;
  }

  const geminiQuota = getGeminiQuotaSummary(nextAccount);

  return (
    <button
      type="button"
      onClick={() => setDismissedKey(alertKey)}
      title={t('cozy.clickToDismiss')}
      className="border-border bg-card text-card-foreground fixed right-4 bottom-4 z-50 w-72 cursor-pointer rounded-[18px] border-[2.5px] p-3 text-left transition-transform active:translate-y-[2px]"
    >
      <div className="bg-warning-soft border-border mb-2 flex items-center gap-1.5 rounded-[10px] border-2 px-2 py-1 text-[11px] font-bold">
        <BellRing className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{t('cozy.lowQuotaTitle', { percent: activeFiveHour })}</span>
      </div>

      <div className="flex items-center gap-2.5">
        {nextAccount.avatar_url ? (
          <img
            src={nextAccount.avatar_url}
            alt={nextAccount.name || ''}
            className="border-border h-9 w-9 shrink-0 rounded-full border-2 object-cover"
          />
        ) : (
          <div className="border-border bg-primary text-primary-foreground flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-xs font-extrabold">
            {nextAccount.name?.[0]?.toUpperCase() || 'A'}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-bold">{nextAccount.name || 'Next Account'}</div>
          <div className="text-muted-foreground truncate text-[11px]">{nextAccount.email}</div>
        </div>
      </div>

      <div className="bg-band border-line-soft mt-2 flex items-center justify-between rounded-[11px] border-2 px-2.5 py-1.5 text-[11px] font-semibold">
        <span>Gemini</span>
        <span className="tabular-nums">
          5h: {geminiQuota.fiveHour !== null ? `${geminiQuota.fiveHour}%` : '--'} · W:{' '}
          {geminiQuota.weekly !== null ? `${geminiQuota.weekly}%` : '--'}
        </span>
      </div>
    </button>
  );
}
