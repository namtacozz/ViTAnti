import type React from 'react';
import { Link } from '@tanstack/react-router';
import {
  ArrowDownUp,
  BellRing,
  Columns2,
  Columns3,
  LayoutGrid,
  RefreshCcw,
  Settings,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import appLogo from '@/assets/icon.png';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { WindowControls } from '@/components/layout/WindowControls';
import { AccountTierFilterDropdown } from '@/modules/cloud-account/components/AccountTierFilterDropdown';
import { CloudAccountLoginDialog } from './CloudAccountLoginDialog';
import { CloudAccountTransferMenu } from './CloudAccountTransferMenu';
import type { GridLayout } from '@/modules/cloud-account/components/CloudAccountList.constants';
import type { AccountTierOption } from '@/modules/cloud-account/utils/account-tier-filter';

interface CloudAccountToolbarProps {
  isForcePollPending: boolean;
  quotaAlertEnabled: boolean;
  tierOptions: AccountTierOption[];
  effectiveSelectedTierKeySet: Set<string>;
  hasActiveTierFilter: boolean;
  tierFilterButtonLabel: string;
  gridLayout: GridLayout;
  getTierOptionLabel: (key: string, label: string) => string;
  onForcePoll: () => void;
  onToggleQuotaAlert: (enabled: boolean) => void;
  onResetTierFilter: () => void;
  onToggleTierFilter: (tierKey: string, checked: boolean) => void;
  onSort: () => void;
  onUpdateGridLayout: (layout: GridLayout) => void;
}

export function CloudAccountToolbar({
  isForcePollPending,
  quotaAlertEnabled,
  tierOptions,
  effectiveSelectedTierKeySet,
  hasActiveTierFilter,
  tierFilterButtonLabel,
  gridLayout,
  getTierOptionLabel,
  onForcePoll,
  onToggleQuotaAlert,
  onResetTierFilter,
  onToggleTierFilter,
  onSort,
  onUpdateGridLayout,
}: CloudAccountToolbarProps) {
  const { t } = useTranslation();

  return (
    <header
      data-slot="cloud-account-toolbar"
      className="bg-card shrink-0 border-b-2 select-none"
    >
      {/* Top Bar: Brand + Icon Actions (Settings, Refresh, Low-quota Switch) + Transfer + Window Controls */}
      <div
        className="bg-band flex items-center justify-between gap-2 border-b-2 border-dashed px-3.5 py-2"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <div
          className="flex items-center gap-2"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <img
            src={appLogo}
            alt="ViTAnti"
            className="border-border h-7 w-7 shrink-0 rounded-[9px] border-2 object-cover"
          />
          <div className="mr-1 leading-tight">
            <div className="text-xs font-extrabold tracking-tight">ViTAnti</div>
            <div className="text-muted-foreground text-[10px] font-semibold">@namtacozz</div>
          </div>

          <Button asChild variant="outline" size="icon-xs" title={t('nav.settings')}>
            <Link to="/settings" aria-label={t('nav.settings')}>
              <Settings className="h-3.5 w-3.5" />
            </Link>
          </Button>

          <Button
            variant="outline"
            size="icon-xs"
            onClick={onForcePoll}
            title={isForcePollPending ? t('cloud.checkingQuota') : t('cloud.checkQuota')}
            aria-label={isForcePollPending ? t('cloud.checkingQuota') : t('cloud.checkQuota')}
            aria-busy={isForcePollPending}
            disabled={isForcePollPending}
          >
            <RefreshCcw className={`h-3.5 w-3.5 ${isForcePollPending ? 'animate-spin' : ''}`} />
          </Button>

          <div
            className="border-border bg-card flex h-7 items-center gap-1.5 rounded-[11px] border-2 px-2 shadow-[0_2px_0_var(--line-soft)]"
            title={t('cozy.lowQuotaAlertToggle')}
          >
            <BellRing
              className={`h-3.5 w-3.5 ${quotaAlertEnabled ? 'text-foreground' : 'text-muted-foreground'}`}
            />
            <Switch
              checked={quotaAlertEnabled}
              onCheckedChange={onToggleQuotaAlert}
              aria-label={t('cozy.lowQuotaAlertToggle')}
              className="scale-75"
            />
          </div>
        </div>

        <div
          className="flex items-center gap-2"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <CloudAccountTransferMenu />
          <div className="bg-border/30 mx-0.5 h-5 w-0.5 rounded-full" />
          <WindowControls />
        </div>
      </div>

      {/* Filter, Sort + Add (left of layout) & Grid Controls */}
      <div className="flex flex-wrap items-center gap-2 px-3.5 py-2">
        <AccountTierFilterDropdown
          options={tierOptions}
          selectedKeys={effectiveSelectedTierKeySet}
          hasActiveFilter={hasActiveTierFilter}
          triggerLabel={tierFilterButtonLabel}
          resetLabel={t('cloud.tierFilter.reset')}
          getOptionLabel={(option) => getTierOptionLabel(option.key, option.label)}
          onReset={onResetTierFilter}
          onToggle={onToggleTierFilter}
        />

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onSort}
          title={t('cozy.sortTooltip')}
          aria-label="Sort"
        >
          <ArrowDownUp className="h-3.5 w-3.5" />
          <span>Sort</span>
        </Button>

        <div className="ml-auto flex items-center gap-2">
          <CloudAccountLoginDialog />

          <div className="flex items-center gap-1 rounded-[11px] border-2 p-0.5">
            <TooltipProvider delayDuration={0}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={gridLayout === 'auto' ? 'secondary' : 'ghost'}
                    size="icon-xs"
                    onClick={() => onUpdateGridLayout('auto')}
                    aria-label={t('cloud.layout.auto')}
                    aria-pressed={gridLayout === 'auto'}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t('cloud.layout.auto')}</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={gridLayout === '2-col' ? 'secondary' : 'ghost'}
                    size="icon-xs"
                    onClick={() => onUpdateGridLayout('2-col')}
                    aria-label={t('cloud.layout.twoCol')}
                    aria-pressed={gridLayout === '2-col'}
                  >
                    <Columns2 className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t('cloud.layout.twoCol')}</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={gridLayout === '3-col' ? 'secondary' : 'ghost'}
                    size="icon-xs"
                    onClick={() => onUpdateGridLayout('3-col')}
                    aria-label={t('cloud.layout.threeCol')}
                    aria-pressed={gridLayout === '3-col'}
                  >
                    <Columns3 className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t('cloud.layout.threeCol')}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      </div>

      {isForcePollPending && (
        <div
          role="status"
          aria-live="polite"
          className="bg-band border-line-soft flex items-center gap-2.5 border-t px-3.5 py-1.5"
        >
          <span className="text-muted-foreground shrink-0 text-[11px] font-semibold">
            {t('cloud.checkingQuota')}
          </span>
          <div className="bg-card border-border relative h-2 flex-1 overflow-hidden rounded-full border">
            <div className="bg-primary h-full w-2/5 animate-pulse rounded-full transition-all duration-300" />
          </div>
        </div>
      )}
    </header>
  );
}
