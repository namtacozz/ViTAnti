import type { CloudQuotaModelInfo } from '@/modules/cloud-account/types';
import type { CloudAccountView } from '@/modules/cloud-account/services/cloud-account-view';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/checkbox';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/shared/ui/utils';

import {
  MoreVertical,
  Trash,
  RefreshCw,
  Box,
  Power,
  Fingerprint,
  Eye,
  EyeOff,
  TriangleAlert,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import { formatAccountLastUsed } from '@/modules/cloud-account/utils/format-last-used';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/ui/use-toast';
import { getLocalizedErrorMessage } from '@/shared/utils/errorMessages';
import { useAppConfig } from '@/modules/config/hooks/useAppConfig';
import { useProviderGrouping } from '@/modules/cloud-account/hooks/useProviderGrouping';
import { ProviderGroup } from '@/modules/cloud-account/components/ProviderGroup';
import {
  clampQuotaPercentage,
  formatAiCreditsAmount,
  formatResetTimeLabel,
  formatResetTimeTitle,
  getQuotaStatus,
} from '@/modules/cloud-account/utils/quota-display';
import { useAccountModelAvailability } from '../hooks/useAccountModelAvailability';
import { ipc } from '@/ipc/manager';
import { CloudAccountProjectIdDialog } from '@/modules/cloud-account/components/CloudAccountProjectIdDialog';
import { getCloudAccountBlockedStatusLabel } from '@/modules/cloud-account/utils/accountValidationStatus';
import type { AntigravityAppTarget } from '@/shared/platform/antigravityAppTarget';
import { AccountTierBadge } from '@/modules/cloud-account/components/AccountTierBadge';
import { CloudAccountClientStatus } from './CloudAccountClientStatus';
import {
  DEFAULT_QUOTA_GROUP_VISIBILITY,
  getVisibleAccountQuota,
  type QuotaGroupVisibility,
} from '@/modules/cloud-account/utils/quota-group-visibility';
import type { QuotaWindow } from '@/modules/cloud-account/utils/quota-groups';
import { DetailedQuotaDisplay } from '@/modules/cloud-account/components/DetailedQuotaDisplay';
import { AccountQuotaWindowSections } from '@/modules/cloud-account/components/AccountQuotaWindowSections';
import { CurrentCycleUsage } from '@/modules/cloud-account/components/CurrentCycleUsage';
import {
  CompactModelQuotaDisplay,
  type CompactModelQuotaItem,
} from '@/modules/cloud-account/components/CompactModelQuotaDisplay';
import { ManualRecommendationBadge } from '@/modules/cloud-account/components/ManualRecommendationBadge';
import type { ManualAccountRecommendation } from '@/modules/cloud-account/utils/manual-account-recommendation';
import { QUOTA_TEXT_COLOR_CLASS_BY_STATUS, QUOTA_BAR_COLOR_CLASS_BY_STATUS } from './quota-colors';
import { isWeeklyQuotaBucket } from '@/modules/cloud-account/utils/quota-groups';
import { useOpenAccountValidationLink } from '@/modules/cloud-account/hooks/useOpenAccountValidationLink';
import { ClearServiceDisabledDialog } from '@/modules/cloud-account/components/ClearServiceDisabledDialog';
import {
  isGeminiWeeklyQuotaItem,
  isClaudeOrGptWeeklyQuotaItem,
  isGeminiQuotaGroup,
  isClaudeOrGptQuotaGroup,
} from '@/modules/cloud-account/utils/minimal-mode-preference';

import type { ModelAvailabilityEntry } from '@/modules/cloud-account/hooks/useAccountModelAvailability';
type ModelQuotaEntry = [string, CloudQuotaModelInfo];
type LiveModelAvailability = ModelAvailabilityEntry;

const GEMINI_LEGACY_MODEL_PATTERN = /gemini-[12](\.|$|-)/i;
const GEMINI_PRO_COMBINED_MODEL_ID = 'gemini-3.1-pro-low/high';

const MODEL_DISPLAY_REPLACEMENTS: Array<[string, string]> = [
  ['gemini-4-argon-high', 'Gemini 4 Argon (High)'],
  ['gemini-4-argon', 'Gemini 4 Argon'],
  [GEMINI_PRO_COMBINED_MODEL_ID, 'Gemini 3.1 Pro (Low/High)'],
  ['gemini-3.1-pro-preview', 'Gemini 3.1 Pro Preview'],
  ['gemini-3-pro-image', 'Gemini 3 Pro Image'],
  ['gemini-3.1-pro', 'Gemini 3.1 Pro'],
  ['gemini-3-pro', 'Gemini 3 Pro'],
  ['gemini-3-flash', 'Gemini 3 Flash'],
  ['claude-sonnet-4-6-thinking', 'Claude 4.6 Sonnet (Thinking)'],
  ['claude-sonnet-4-6', 'Claude 4.6 Sonnet'],
  ['claude-sonnet-4-5-thinking', 'Claude 4.5 Sonnet (Thinking)'],
  ['claude-sonnet-4-5', 'Claude 4.5 Sonnet'],
  ['claude-opus-4-6-thinking', 'Claude 4.6 Opus (Thinking)'],
  ['claude-opus-4-5-thinking', 'Claude 4.5 Opus (Thinking)'],
  ['claude-3-5-sonnet', 'Claude 3.5 Sonnet'],
];

function formatCreditsExpiry(expiryDate: string): string {
  if (!expiryDate) {
    return '';
  }

  try {
    const date = new Date(expiryDate);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return expiryDate;
  }
}

function formatModelDisplayName(modelName: string): string {
  let displayName = modelName.replace('models/', '');
  for (const [source, target] of MODEL_DISPLAY_REPLACEMENTS) {
    displayName = displayName.replace(source, target);
  }

  return displayName
    .replace(/-/g, ' ')
    .split(' ')
    .map((word) => (word.length > 2 ? word.charAt(0).toUpperCase() + word.slice(1) : word))
    .join(' ');
}

function formatCompactDuration(milliseconds: number): string {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }
  return `${remainingSeconds}s`;
}

function getAvailabilityModelCandidates(modelName: string): Set<string> {
  const normalized = modelName.replace(/^models\//i, '').toLowerCase();
  const candidates = new Set([normalized]);

  if (
    normalized === GEMINI_PRO_COMBINED_MODEL_ID ||
    normalized === 'gemini-3.1-pro' ||
    normalized === 'gemini-3.1-pro-high' ||
    normalized === 'gemini-3-pro-high'
  ) {
    candidates.add('gemini-pro-agent');
    candidates.add('gemini-3.1-pro-low');
    candidates.add('gemini-3.1-pro-high');
    candidates.add('gemini-3.1-pro-preview');
    candidates.add('gemini-3-pro-preview');
  }

  if (normalized === 'gemini-3.5-flash') {
    candidates.add('gemini-3.5-flash-extra-low');
    candidates.add('gemini-3.5-flash-low');
    candidates.add('gemini-3-flash-agent');
  }

  if (normalized === 'gemini-4-argon') {
    candidates.add('gemini-4-argon-low');
    candidates.add('gemini-4-argon-medium');
    candidates.add('gemini-4-argon-high');
  }

  if (normalized === 'gemini-3.8-flash') {
    candidates.add('gemini-3.8-flash-low');
    candidates.add('gemini-3.8-flash-medium');
    candidates.add('gemini-3.8-flash-high');
  }

  if (normalized === 'gemini-3.7-flash') {
    candidates.add('gemini-3.7-flash-low');
    candidates.add('gemini-3.7-flash-medium');
    candidates.add('gemini-3.7-flash-high');
    candidates.add('gemini-3.7-flash-tiered');
    candidates.add('gemini-3.6-flash');
    candidates.add('gemini-3.6-flash-low');
    candidates.add('gemini-3.6-flash-medium');
    candidates.add('gemini-3.6-flash-high');
    candidates.add('gemini-3.6-flash-tiered');
  }

  if (normalized === 'gemini-3.1-flash-image' || normalized === 'gemini-3-flash-image') {
    candidates.add('gemini-3.1-flash-image');
    candidates.add('gemini-3-flash-image');
  }

  if (normalized === 'gemini-3-pro-image' || normalized === 'gemini-3.1-pro-image') {
    candidates.add('gemini-3-pro-image');
    candidates.add('gemini-3.1-pro-image');
  }

  return candidates;
}

function findModelAvailability(
  availabilityEntries: LiveModelAvailability[],
  accountId: string,
  modelName: string,
): LiveModelAvailability | undefined {
  const candidates = getAvailabilityModelCandidates(modelName);
  return availabilityEntries
    .filter(
      (entry) =>
        entry.accountId === accountId &&
        candidates.has(entry.modelId.replace(/^models\//i, '').toLowerCase()),
    )
    .sort((left, right) => right.detectedAt - left.detectedAt)[0];
}

interface CloudAccountCardProps {
  account: CloudAccountView;
  quotaWindow?: QuotaWindow;
  quotaGroupVisibility?: QuotaGroupVisibility;
  isMinimalMode?: boolean;
  onRefresh: (id: string) => void;
  onDelete: (id: string) => void;
  onSwitch: (id: string, appTarget?: AntigravityAppTarget) => void;
  onManageIdentity: (id: string) => void;
  toast?: ReturnType<typeof useToast>['toast'];
  isSelected?: boolean;
  onToggleSelection?: (id: string, selected: boolean) => void;
  isRefreshing?: boolean;
  isDeleting?: boolean;
  isSwitching?: boolean;
  recommendations?: readonly ManualAccountRecommendation[];
}

export function CloudAccountCard({
  account,
  quotaWindow = 'both',
  quotaGroupVisibility = DEFAULT_QUOTA_GROUP_VISIBILITY,
  isMinimalMode = false,
  onRefresh,
  onDelete,
  onSwitch,
  onManageIdentity,
  toast: customToast,
  isSelected = false,
  onToggleSelection,
  isRefreshing,
  isDeleting,
  isSwitching,
  recommendations,
}: CloudAccountCardProps) {
  const { t, i18n } = useTranslation();
  const { toast: defaultToast } = useToast();
  const toast = customToast ?? defaultToast;

  const validationLink = useOpenAccountValidationLink();
  const { config, saveConfig } = useAppConfig();
  const {
    enabled: providerGroupingsEnabled,
    getAccountStats,
    isProviderCollapsed,
    toggleProviderCollapse,
  } = useProviderGrouping();
  const modelAvailability = useAccountModelAvailability(account.id);

  const getQuotaTextColorClass = (percentage: number) => {
    const quotaStatus = getQuotaStatus(percentage);
    return QUOTA_TEXT_COLOR_CLASS_BY_STATUS[quotaStatus];
  };

  const getQuotaBarColorClass = (percentage: number) => {
    const quotaStatus = getQuotaStatus(percentage);
    return QUOTA_BAR_COLOR_CLASS_BY_STATUS[quotaStatus];
  };

  const formatQuotaLabel = (percentage: number) => {
    if (percentage === 0) {
      return t('cloud.card.rateLimitedQuota');
    }
    return `${percentage}%`;
  };

  const formatResetTimeLabelText = (resetTime?: string) => {
    return formatResetTimeLabel(resetTime, {
      prefix: t('cloud.card.resetPrefix'),
      unknown: t('cloud.card.resetUnknown'),
    });
  };

  const formatResetTimeTitleText = (resetTime?: string) => {
    return formatResetTimeTitle(resetTime, t('cloud.card.resetTime'));
  };

  const allModelEntries = Object.entries(account.quota?.models || {}) as ModelQuotaEntry[];

  const {
    models: mergedModelQuotas,
    providerModels,
    groups: detailedGroups,
    weeklyItems: weeklyQuotaItems,
    fiveHourHidden,
    weeklyHidden,
  } = getVisibleAccountQuota(account.quota, config?.model_visibility ?? {}, quotaGroupVisibility);

  const geminiModels = Object.entries(mergedModelQuotas)
    .filter(([name]) => name.includes('gemini') && !GEMINI_LEGACY_MODEL_PATTERN.test(name))
    .sort((a, b) => b[1].percentage - a[1].percentage);

  const claudeModels = Object.entries(mergedModelQuotas)
    .filter(([name]) => name.includes('claude'))
    .sort((a, b) => b[1].percentage - a[1].percentage);

  const hasVisibleQuotaModels = geminiModels.length > 0 || claudeModels.length > 0;
  const hasDetailedQuota = detailedGroups.some((group) =>
    group.buckets.some((bucket) => !isWeeklyQuotaBucket(bucket)),
  );

  const renderQuotaModelGroup = (title: string, models: ModelQuotaEntry[]) => {
    if (models.length === 0) return null;
    return (
      <div key={title} className="space-y-1">
        <div className="flex items-center gap-1.5 px-2 py-1">
          <span className="text-muted-foreground/70 text-xs leading-5 font-medium tracking-[0.02em] uppercase">
            {title}
          </span>
          <div className="bg-border/50 h-px flex-1" />
        </div>
        {models.map(([modelName, info]) => {
          const availability = findModelAvailability(modelAvailability, account.id, modelName);
          const now = Date.now();
          const isLiveLimitActive = !!availability && availability.unavailableUntil > now;
          const statusLabel = availability?.status ? `HTTP ${availability.status}` : 'ERR';
          const reasonLabel =
            availability?.reason === 'model_not_supported'
              ? t('cloud.card.liveLimitModelNotSupported', 'Model not supported')
              : availability?.reason === 'model_forbidden'
                ? t('cloud.card.liveLimitModelForbidden', 'Model forbidden')
                : availability?.reason === 'quota_exhausted'
                  ? t('cloud.card.liveLimitQuotaExhausted', 'Quota exhausted')
                  : availability?.reason === 'capacity_exhausted'
                    ? t('cloud.card.liveLimitCapacityExhausted', 'Server capacity exhausted (503)')
                    : t('cloud.card.liveLimitRateLimited', 'Rate limited');
          const liveLimitTimingLabel = availability
            ? isLiveLimitActive
              ? t('cloud.card.liveLimitRemaining', '{{duration}} remaining', {
                  duration: formatCompactDuration(availability.unavailableUntil - now),
                })
              : t('cloud.card.liveLimitDetectedAgo', 'detected {{duration}} ago', {
                  duration: formatCompactDuration(now - availability.detectedAt),
                })
            : null;
          const availabilityTitle = availability
            ? [
                isLiveLimitActive
                  ? t(
                      'cloud.card.liveLimitActiveTitle',
                      'The live upstream endpoint is temporarily unavailable.',
                    )
                  : t(
                      'cloud.card.liveLimitRecentTitle',
                      'The live upstream endpoint recently returned an error.',
                    ),
                `${statusLabel}: ${reasonLabel}.`,
                t(
                  'cloud.card.liveLimitQuotaSnapshot',
                  'The quota snapshot can still show {{percentage}}%.',
                  { percentage: info.percentage },
                ),
                availability.message
                  ? t('cloud.card.liveLimitMessage', 'Message: {{message}}', {
                      message: availability.message,
                    })
                  : null,
              ]
                .filter(Boolean)
                .join(' ')
            : modelName;
          return (
            <div
              key={modelName}
              className={cn(
                'group/item hover:bg-muted/60 hover:border-border/60 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-md border border-transparent px-3 py-2 text-sm transition-all [@media(max-width:760px)]:gap-2',
                availability &&
                  'border-amber-400/60 bg-amber-50/70 ring-1 ring-amber-400/20 dark:border-amber-500/60 dark:bg-amber-950/25',
                isLiveLimitActive &&
                  'border-rose-400/70 bg-rose-50/80 ring-rose-400/25 dark:border-rose-500/70 dark:bg-rose-950/30',
              )}
              title={availabilityTitle}
            >
              <div className="min-w-0">
                <span
                  className={cn(
                    'text-foreground flex min-w-0 items-center gap-1 truncate font-medium',
                    availability && 'text-amber-700 dark:text-amber-300',
                    isLiveLimitActive && 'text-rose-700 dark:text-rose-300',
                  )}
                >
                  {availability && (
                    <TriangleAlert
                      className={cn(
                        'size-3 shrink-0 text-amber-500',
                        isLiveLimitActive && 'text-rose-500',
                      )}
                      aria-hidden="true"
                    />
                  )}
                  <span className="truncate">{formatModelDisplayName(modelName)}</span>
                </span>
                {availability && liveLimitTimingLabel && (
                  <span
                    className={cn(
                      'mt-0.5 block truncate text-xs leading-tight text-amber-700/80 dark:text-amber-300/80',
                      isLiveLimitActive && 'text-rose-700/80 dark:text-rose-300/80',
                    )}
                  >
                    {reasonLabel} · {liveLimitTimingLabel}
                  </span>
                )}
              </div>
              <div className="flex flex-col items-end gap-1">
                <span
                  className="text-muted-foreground text-xs leading-5"
                  title={formatResetTimeTitleText(info.resetTime)}
                >
                  {formatResetTimeLabelText(info.resetTime)}
                </span>
                <div className="flex items-baseline gap-1">
                  {availability && (
                    <span
                      className={cn(
                        'rounded bg-amber-500/15 px-1 py-px font-mono text-xs leading-5 font-medium text-amber-700 dark:text-amber-300',
                        isLiveLimitActive && 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
                      )}
                    >
                      {statusLabel}
                    </span>
                  )}
                  <span
                    className={cn(
                      'font-mono text-xs leading-5 font-medium',
                      availability
                        ? isLiveLimitActive
                          ? 'text-rose-700 dark:text-rose-300'
                          : 'text-amber-700 dark:text-amber-300'
                        : getQuotaTextColorClass(info.percentage),
                    )}
                  >
                    {info.percentage}%
                  </span>
                  <div className="bg-muted/70 h-1.5 w-20 overflow-hidden rounded-full [@media(max-width:760px)]:w-12">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${getQuotaBarColorClass(info.percentage)}`}
                      style={{ width: `${clampQuotaPercentage(info.percentage)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const emptyQuotaState = (
    <div className="text-muted-foreground flex flex-col items-center justify-center py-4">
      <Box className="mb-2 h-8 w-8 opacity-20" />
      <span className="text-xs">{t('cloud.card.noQuota')}</span>
    </div>
  );

  const providerStats = providerGroupingsEnabled
    ? getAccountStats({
        ...account,
        quota: account.quota ? { ...account.quota, models: providerModels } : undefined,
      })
    : null;
  const overallQuotaBar =
    providerStats && providerStats.visibleModels > 0 ? (
      <div className="bg-muted/40 flex items-center justify-between rounded-lg px-3 py-1.5 text-xs">
        <span className="font-medium">{t('settings.providerGroupings.overall')}</span>
        <div className="flex items-center gap-2">
          <span
            className={`font-mono font-bold ${getQuotaTextColorClass(providerStats.overallPercentage)}`}
          >
            {formatQuotaLabel(providerStats.overallPercentage)}
          </span>
          <div className="bg-muted h-1.5 w-16 overflow-hidden rounded-full">
            <div
              className={`h-full rounded-full transition-all duration-300 ${getQuotaBarColorClass(providerStats.overallPercentage)}`}
              style={{
                width: `${clampQuotaPercentage(providerStats.overallPercentage)}%`,
              }}
            />
          </div>
        </div>
      </div>
    ) : null;

  const providerGroupedQuotaSection =
    providerStats && providerStats.visibleModels > 0 ? (
      <>
        {overallQuotaBar}

        <div className="mt-3 space-y-2">
          {providerStats.providers.map((group) => (
            <ProviderGroup
              key={group.providerKey}
              stats={group}
              isCollapsed={isProviderCollapsed(account.id, group.providerKey)}
              onToggleCollapse={() => toggleProviderCollapse(account.id, group.providerKey)}
              getQuotaTextColorClass={getQuotaTextColorClass}
              getQuotaBarColorClass={getQuotaBarColorClass}
              formatQuotaLabel={formatQuotaLabel}
              formatResetTimeLabel={formatResetTimeLabelText}
              formatResetTimeTitle={formatResetTimeTitleText}
              leftLabel={t('cloud.card.left')}
            />
          ))}
        </div>
      </>
    ) : (
      emptyQuotaState
    );

  const showFiveHour = quotaWindow !== 'weekly' && !fiveHourHidden;
  const showWeekly = quotaWindow !== '5h' && !weeklyHidden;

  const geminiGroup = detailedGroups.find((g) => isGeminiQuotaGroup(g));
  const claudeGroup = detailedGroups.find((g) => isClaudeOrGptQuotaGroup(g));

  const pickFiveHourBucket = (group: typeof geminiGroup) => {
    const buckets = group?.buckets.filter((b) => !isWeeklyQuotaBucket(b)) ?? [];
    if (buckets.length === 0) return null;
    return buckets.reduce((min, b) => (b.remaining_fraction < min.remaining_fraction ? b : min), buckets[0]);
  };

  const gemini5h = pickFiveHourBucket(geminiGroup);
  const claude5h = pickFiveHourBucket(claudeGroup);
  const geminiWeekly = weeklyQuotaItems.find((item) => isGeminiWeeklyQuotaItem(item)) ?? null;
  const claudeWeekly = weeklyQuotaItems.find((item) => isClaudeOrGptWeeklyQuotaItem(item)) ?? null;

  const modelRows = [
    {
      key: 'gemini',
      label: 'Gemini',
      fiveHour: gemini5h
        ? { percentage: Math.round(gemini5h.remaining_fraction * 100), resetTime: gemini5h.reset_time }
        : null,
      weekly: geminiWeekly
        ? { percentage: geminiWeekly.percentage, resetTime: geminiWeekly.resetTime }
        : null,
    },
    {
      key: 'claude',
      label: 'Claude & GPT',
      fiveHour: claude5h
        ? { percentage: Math.round(claude5h.remaining_fraction * 100), resetTime: claude5h.reset_time }
        : null,
      weekly: claudeWeekly
        ? { percentage: claudeWeekly.percentage, resetTime: claudeWeekly.resetTime }
        : null,
    },
  ];

  const renderQuotaMetric = (
    windowLabel: string,
    metric: { percentage: number; resetTime?: string | null } | null,
  ) => {
    if (!metric) {
      return (
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>{windowLabel}</span>
          <span>--</span>
        </div>
      );
    }
    const status = getQuotaStatus(metric.percentage);
    const resetText = metric.resetTime ? formatResetTimeLabelText(metric.resetTime) : '';
    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-1 text-[11px] leading-none">
          <span className="text-muted-foreground font-medium">{windowLabel}</span>
          <div className="flex items-center gap-1.5">
            {resetText && (
              <span
                className="text-muted-foreground/80 truncate text-[10px]"
                title={metric.resetTime ? formatResetTimeTitleText(metric.resetTime) : undefined}
              >
                {resetText}
              </span>
            )}
            <span className={cn('font-mono font-semibold', QUOTA_TEXT_COLOR_CLASS_BY_STATUS[status])}>
              {metric.percentage}%
            </span>
          </div>
        </div>
        <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
          <div
            className={cn('h-full rounded-full transition-all duration-300', QUOTA_BAR_COLOR_CLASS_BY_STATUS[status])}
            style={{ width: `${clampQuotaPercentage(metric.percentage)}%` }}
          />
        </div>
      </div>
    );
  };

  const hasRecommendation = Boolean(recommendations && recommendations.length > 0);
  const isInUse = Boolean(
    account.is_active_agy || account.is_active_classic || account.is_active_ide || account.is_active,
  );

  return (
    <Card
      data-slot="cloud-account-card"
      role="article"
      aria-label={account.email}
      className={cn(
        'group bg-card border-border relative flex h-full flex-col justify-between overflow-hidden rounded-[18px] border-[2.5px] p-3.5 shadow-none transition-colors hover:outline hover:outline-1 hover:outline-border',
        hasRecommendation && 'bg-active border-[3px]',
      )}
    >
      {/* Header: Avatar, Name, Tier, Email + Recommend Next, Refresh, Delete */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {account.avatar_url ? (
            <img
              src={account.avatar_url}
              alt={account.name || ''}
              className="bg-muted h-8 w-8 shrink-0 rounded-full border object-cover"
            />
          ) : (
            <div className="bg-primary/10 text-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold">
              {account.name?.[0]?.toUpperCase() || 'A'}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-semibold leading-tight">
                {account.name || t('cloud.card.unknown')}
              </span>
              <AccountTierBadge
                account={account}
                unknownLabel={t('cloud.tierFilter.unknown')}
                className="h-4 shrink-0 rounded-sm px-1.5 py-0 text-[10px] leading-4 font-medium"
              />
            </div>
            <div className="text-muted-foreground mt-0.5 truncate text-xs" title={account.email}>
              {account.email}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <TooltipProvider>
            <Tooltip delayDuration={300}>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className="hover:bg-muted h-7 w-7 cursor-pointer"
                  onClick={() => onRefresh(account.id)}
                  aria-label={t('cloud.card.refresh')}
                  disabled={isRefreshing}
                >
                  <RefreshCw className={cn('h-3.5 w-3.5', isRefreshing && 'animate-spin')} />
                </Button>
              </TooltipTrigger>
              <TooltipContent className="text-xs">{t('cloud.card.refresh')}</TooltipContent>
            </Tooltip>

            <Tooltip delayDuration={300}>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive h-7 w-7 cursor-pointer"
                  onClick={() => onDelete(account.id)}
                  aria-label={t('cloud.card.delete')}
                  disabled={isDeleting}
                >
                  <Trash className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent className="text-xs">{t('cloud.card.delete')}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {(hasRecommendation || isInUse) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {isInUse && (
            <Badge
              variant="secondary"
              className="border-border bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-0.5 text-[11px] font-extrabold"
            >
              <CheckCircle2 className="h-3 w-3" />
              <span>{t('cloud.card.inUse')}</span>
            </Badge>
          )}
          {hasRecommendation && recommendations && (
            <ManualRecommendationBadge recommendation={recommendations[0]} />
          )}
        </div>
      )}

      {/* Body: Quota 5h & Weekly for 2 model groups */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {modelRows.map((row) => (
          <div
            key={row.key}
            className="bg-band/70 border-line-soft space-y-2 rounded-[14px] border-2 px-2.5 py-2"
          >
            <div className="truncate text-[11px] font-bold tracking-tight">{row.label}</div>
            {showFiveHour && renderQuotaMetric(t('cloud.quota-window.five-hours-short'), row.fiveHour)}
            {showWeekly && renderQuotaMetric(t('cloud.quota-window.weekly-short'), row.weekly)}
          </div>
        ))}
      </div>
    </Card>
  );
}

interface CompactCloudAccountCardProps {
  account: CloudAccountView;
  quotaWindow?: QuotaWindow;
  quotaGroupVisibility?: QuotaGroupVisibility;
  isMinimalMode?: boolean;
  onRefresh: (id: string) => void;
  onDelete: (id: string) => void;
  onSwitch: (id: string, appTarget?: AntigravityAppTarget) => void;
  onManageIdentity: (id: string) => void;
  toast?: ReturnType<typeof useToast>['toast'];
  isRefreshing?: boolean;
  isDeleting?: boolean;
  isSwitching?: boolean;
  switchingTarget?: AntigravityAppTarget;
  recommendations?: readonly ManualAccountRecommendation[];
}

export function CompactCloudAccountCard({
  account,
  quotaWindow = 'both',
  quotaGroupVisibility = DEFAULT_QUOTA_GROUP_VISIBILITY,
  isMinimalMode = false,
  onRefresh,
  onDelete,
  onSwitch,
  onManageIdentity,
  toast: customToast,
  isRefreshing,
  isDeleting,
  isSwitching,
  recommendations,
}: CompactCloudAccountCardProps) {
  const { t } = useTranslation();
  const { toast: defaultToast } = useToast();
  const toast = customToast ?? defaultToast;

  const validationLink = useOpenAccountValidationLink();
  const { config } = useAppConfig();

  const {
    models: mergedModelQuotas,
    groups: detailedGroups,
    weeklyItems: weeklyQuotaItems,
    fiveHourHidden,
    weeklyHidden,
  } = getVisibleAccountQuota(account.quota, config?.model_visibility ?? {}, quotaGroupVisibility);

  const nonWeeklyGroupItems: CompactModelQuotaItem[] = detailedGroups
    .filter((group) => isGeminiQuotaGroup(group) || isClaudeOrGptQuotaGroup(group))
    .flatMap((group) => {
      const nonWeeklyBuckets = group.buckets.filter((bucket) => !isWeeklyQuotaBucket(bucket));
      return nonWeeklyBuckets.map((bucket) => {
        const groupName = group.display_name.replace(/\s+models?$/i, '').trim();
        const label =
          nonWeeklyBuckets.length > 1 && bucket.display_name
            ? `${groupName} · ${bucket.display_name}`
            : groupName || bucket.display_name || t('cloud.card.quotaGroupUnknown');
        return {
          id: `${group.display_name}:${bucket.bucket_id}:${bucket.window}`,
          label,
          percentage: Math.round(bucket.remaining_fraction * 100),
          resetTime: bucket.reset_time,
        };
      });
    })
    .sort((a, b) => b.percentage - a.percentage);

  const showFiveHour = quotaWindow !== 'weekly' && !fiveHourHidden;
  const showWeekly = quotaWindow !== '5h' && !weeklyHidden;

  const pickFiveHourBucket = (group: (typeof detailedGroups)[number] | undefined) => {
    const buckets = group?.buckets.filter((b) => !isWeeklyQuotaBucket(b)) ?? [];
    if (buckets.length === 0) return null;
    return buckets.reduce((min, b) => (b.remaining_fraction < min.remaining_fraction ? b : min), buckets[0]);
  };

  const gemini5h = pickFiveHourBucket(detailedGroups.find((g) => isGeminiQuotaGroup(g)));
  const claude5h = pickFiveHourBucket(detailedGroups.find((g) => isClaudeOrGptQuotaGroup(g)));
  const geminiWeekly = weeklyQuotaItems.find((item) => isGeminiWeeklyQuotaItem(item)) ?? null;
  const claudeWeekly = weeklyQuotaItems.find((item) => isClaudeOrGptWeeklyQuotaItem(item)) ?? null;

  const modelRows = [
    {
      key: 'gemini',
      label: 'Gemini',
      fiveHour: gemini5h
        ? { percentage: Math.round(gemini5h.remaining_fraction * 100), resetTime: gemini5h.reset_time }
        : null,
      weekly: geminiWeekly
        ? { percentage: geminiWeekly.percentage, resetTime: geminiWeekly.resetTime }
        : null,
    },
    {
      key: 'claude',
      label: 'Claude & GPT',
      fiveHour: claude5h
        ? { percentage: Math.round(claude5h.remaining_fraction * 100), resetTime: claude5h.reset_time }
        : null,
      weekly: claudeWeekly
        ? { percentage: claudeWeekly.percentage, resetTime: claudeWeekly.resetTime }
        : null,
    },
  ];

  const renderCompactPill = (
    windowLabel: string,
    metric: { percentage: number; resetTime?: string | null } | null,
  ) => {
    if (!metric) {
      return (
        <span className="text-muted-foreground text-[11px]">
          {windowLabel}: --
        </span>
      );
    }
    const status = getQuotaStatus(metric.percentage);
    return (
      <span
        className="inline-flex items-center gap-1 text-[11px]"
        title={metric.resetTime ? formatResetTimeTitle(metric.resetTime, t('cloud.card.resetTime')) : undefined}
      >
        <span className="text-muted-foreground">{windowLabel}</span>
        <span className={cn('font-mono font-semibold', QUOTA_TEXT_COLOR_CLASS_BY_STATUS[status])}>
          {metric.percentage}%
        </span>
      </span>
    );
  };

  const hasRecommendation = Boolean(recommendations && recommendations.length > 0);
  const isInUse = Boolean(
    account.is_active_agy || account.is_active_classic || account.is_active_ide || account.is_active,
  );

  return (
    <div
      role="article"
      aria-label={account.email}
      className={cn(
        'group bg-card hover:border-primary/40 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border px-3 py-2 transition-colors',
        hasRecommendation && 'border-primary/50 bg-primary/[0.03]',
      )}
    >
      {/* Avatar, Name, Tier, Email */}
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        {account.avatar_url ? (
          <img
            src={account.avatar_url}
            alt={account.name || ''}
            className="bg-muted h-7 w-7 shrink-0 rounded-full border object-cover"
          />
        ) : (
          <div className="bg-primary/10 text-primary flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold">
            {account.name?.[0]?.toUpperCase() || 'A'}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="min-w-0 truncate text-sm font-semibold">
              {account.name || t('cloud.card.unknown')}
            </span>
            <AccountTierBadge
              account={account}
              unknownLabel={t('cloud.tierFilter.unknown')}
              className="h-4 shrink-0 px-1.5 py-0 text-[10px] leading-4"
            />
            {recommendations && recommendations.length > 0 && (
              <ManualRecommendationBadge recommendation={recommendations[0]} />
            )}
          </div>
          <div className="text-muted-foreground truncate text-xs" title={account.email}>
            {account.email}
          </div>
        </div>
      </div>

      {/* Quota 5h & Weekly for 2 model groups */}
      <div className="flex flex-wrap items-center gap-3">
        {modelRows.map((row) => (
          <div
            key={row.key}
            className="bg-muted/35 flex items-center gap-2 rounded-md border border-border/50 px-2 py-1"
          >
            <span className="text-[11px] font-semibold">{row.label}</span>
            {showFiveHour && renderCompactPill(t('cloud.quota-window.five-hours-short'), row.fiveHour)}
            {showWeekly && renderCompactPill(t('cloud.quota-window.weekly-short'), row.weekly)}
          </div>
        ))}
      </div>

      {/* Refresh & Delete */}
      <div className="flex shrink-0 items-center gap-1">
        <TooltipProvider>
          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-xs"
                className="hover:bg-muted h-7 w-7 cursor-pointer"
                onClick={() => onRefresh(account.id)}
                aria-label={t('cloud.card.refresh')}
                disabled={isRefreshing}
              >
                <RefreshCw className={cn('h-3.5 w-3.5', isRefreshing && 'animate-spin')} />
              </Button>
            </TooltipTrigger>
            <TooltipContent className="text-xs">{t('cloud.card.refresh')}</TooltipContent>
          </Tooltip>

          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-xs"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive h-7 w-7 cursor-pointer"
                onClick={() => onDelete(account.id)}
                aria-label={t('cloud.card.delete')}
                disabled={isDeleting}
              >
                <Trash className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent className="text-xs">{t('cloud.card.delete')}</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
}
