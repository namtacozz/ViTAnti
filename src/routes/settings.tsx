import { SettingsSaveFeedback } from '@/modules/config/components/SettingsSaveFeedback';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useTheme } from '@/components/shared/theme-provider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FeedbackState } from '@/components/ui/feedback-state';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { useQuery } from '@tanstack/react-query';
import { checkForUpdates, getAppVersion, getPlatform } from '@/modules/app-shell/actions/app';
import { useTranslation } from 'react-i18next';
import { DesktopAppearanceSettings } from '@/modules/app-shell/components/DesktopAppearanceSettings';
import { useAppConfig } from '@/modules/config/hooks/useAppConfig';
import { useToast } from '@/components/ui/use-toast';
import {
  Loader2,
  FolderOpen,
  RefreshCw,
  X,
  Settings,
  Palette,
  Users,
  ArrowLeft,
} from 'lucide-react';
import { WindowControls } from '@/components/layout/WindowControls';
import { useState } from 'react';
import {
  detectAgyCliExecutable,
  getAntigravityArgs,
  patchConfiguredAgyBinary,
  selectAgyCliExecutable,
  selectAntigravityExecutable,
} from '@/modules/antigravity-runtime/actions/system';

function parseArgsInput(value: string): string[] {
  const args: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;

  for (const char of value.trim()) {
    if ((char === '"' || char === "'") && !quote) {
      quote = char;
      continue;
    }

    if (quote === char) {
      quote = null;
      continue;
    }

    if (/\s/.test(char) && !quote) {
      if (current) {
        args.push(current);
        current = '';
      }
      continue;
    }

    current += char;
  }

  if (current) {
    args.push(current);
  }

  return args;
}

function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { t } = useTranslation();
  const settings = useAppConfig();
  const {
    config,
    isLoading,
    saveConfig,
    serviceAvailable,
    retryService,
  } = settings;
  const { toast } = useToast();

  // Local draft overrides for executable paths and arguments
  const [antigravityExecutableDraft, setAntigravityExecutable] = useState<string | null>(null);
  const [antigravityCliExecutableDraft, setAntigravityCliExecutable] = useState<string | null>(
    null,
  );
  const [antigravityArgsDraft, setAntigravityArgs] = useState<string | null>(null);
  const [isCheckingUpdates, setIsCheckingUpdates] = useState(false);
  const [updateCheckStatus, setUpdateCheckStatus] = useState<string | null>(null);
  const [isDetectingAgy, setIsDetectingAgy] = useState(false);
  const [isPatchingAgy, setIsPatchingAgy] = useState(false);

  const proxyConfig = config?.proxy;
  const antigravityExecutable = antigravityExecutableDraft ?? config?.antigravity_executable ?? '';
  const antigravityCliExecutable =
    antigravityCliExecutableDraft ?? config?.antigravity_cli_executable ?? '';
  const antigravityArgs = antigravityArgsDraft ?? (config?.antigravity_args || []).join(' ');

  const { data: appVersion } = useQuery({
    queryKey: ['app', 'version'],
    queryFn: getAppVersion,
  });

  const { data: platform } = useQuery({
    queryKey: ['app', 'platform'],
    queryFn: getPlatform,
  });

  const isAutoStartSupported =
    platform === 'win32' || platform === 'darwin' || platform === 'linux';
  const isMac = platform === 'darwin';

  const saveAntigravityExecutable = async (value: string) => {
    const executablePath = value.trim();
    setAntigravityExecutable(null);
    if (config) {
      await saveConfig({
        ...config,
        antigravity_executable: executablePath || null,
      });
    }
  };

  const handleSelectAntigravityExecutable = async () => {
    const selectedPath = await selectAntigravityExecutable('classic');
    if (selectedPath) {
      await saveAntigravityExecutable(selectedPath);
    }
  };

  const saveAntigravityCliExecutable = async (value: string) => {
    const executablePath = value.trim();
    setAntigravityCliExecutable(null);
    if (config) {
      await saveConfig({
        ...config,
        antigravity_cli_executable: executablePath || null,
      });
    }
  };

  const handleSelectAntigravityCliExecutable = async () => {
    const selectedPath = await selectAgyCliExecutable();
    if (selectedPath) {
      await saveAntigravityCliExecutable(selectedPath);
    }
  };

  const handleDetectAntigravityCliExecutable = async () => {
    setIsDetectingAgy(true);
    try {
      const detectedPath = await detectAgyCliExecutable();
      await saveAntigravityCliExecutable(detectedPath);
      toast({
        title: t('settings.account.agy_cli_detected'),
        description: detectedPath,
      });
    } catch (error) {
      toast({
        error,
        title: t('settings.account.agy_cli_detect_failed'),
        description: error instanceof Error ? error.message : String(error),
        variant: 'destructive',
      });
    } finally {
      setIsDetectingAgy(false);
    }
  };

  const handlePatchAgyBinary = async () => {
    setIsPatchingAgy(true);
    try {
      await saveAntigravityCliExecutable(antigravityCliExecutable);
      const result = await patchConfiguredAgyBinary();
      const statusKey =
        result.status === 'patched'
          ? 'settings.account.agy_patch_success'
          : 'settings.account.agy_patch_already_applied';
      toast({
        title: t(statusKey),
        description: t('settings.account.agy_patch_result', {
          architectures: result.architectures.join(', '),
          backupPath: result.backupPath || t('settings.account.agy_patch_no_backup'),
          format: result.format,
        }),
      });
    } catch (error) {
      toast({
        error,
        title: t('settings.account.agy_patch_failed'),
        description: error instanceof Error ? error.message : String(error),
        variant: 'destructive',
      });
    } finally {
      setIsPatchingAgy(false);
    }
  };

  const saveAntigravityArgs = async (value: string) => {
    const launchArgs = parseArgsInput(value);
    setAntigravityArgs(null);
    if (config) {
      await saveConfig({
        ...config,
        antigravity_args: launchArgs,
      });
    }
  };

  const handleDetectAntigravityArgs = async () => {
    const detectedArgs = await getAntigravityArgs('classic');
    setAntigravityArgs(null);
    if (config) {
      await saveConfig({
        ...config,
        antigravity_args: detectedArgs,
      });
    }
  };

  const handleCheckForUpdates = async () => {
    setIsCheckingUpdates(true);
    setUpdateCheckStatus(t('update.checking'));
    try {
      const result = await checkForUpdates();
      if (result.status === 'up-to-date') {
        const msg = t('update.upToDate');
        setUpdateCheckStatus(msg);
        toast({ title: msg });
      } else if (result.status === 'unsupported') {
        const msg = t('update.unsupported');
        setUpdateCheckStatus(msg);
        toast({ title: msg });
      } else if (result.status === 'available') {
        const msg = t('update.title');
        setUpdateCheckStatus(msg);
      } else if (result.status === 'error') {
        setUpdateCheckStatus(result.message);
        toast({
          title: t('update.checkFailed'),
          description: result.message,
          variant: 'destructive',
        });
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : t('common.unknown');
      setUpdateCheckStatus(msg);
      toast({
        error,
        title: t('update.checkFailed'),
        description: msg,
        variant: 'destructive',
      });
    } finally {
      setIsCheckingUpdates(false);
    }
  };

  if (isLoading || !proxyConfig) {
    return (
      <FeedbackState
        kind="loading"
        title={t('common.loading')}
        description={t('common.reading-settings')}
        className="h-full"
      />
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div
        className="bg-card/90 flex shrink-0 items-center justify-between gap-3 border-b-2 px-5 py-3 select-none"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <div
          className="flex items-center gap-3"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              <span>{t('nav.accounts')}</span>
            </Link>
          </Button>
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4" aria-hidden="true" />
            <h1 className="text-base font-bold">{t('settings.title')}</h1>
          </div>
        </div>

        <WindowControls />
      </div>

      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5"
        style={{ transform: 'translateZ(0)' }}
      >
        <div className="mx-auto max-w-4xl space-y-5">
          <SettingsSaveFeedback {...settings} />

          {!serviceAvailable && (
            <div role="alert" className="space-y-2">
              <p>
                {t(
                  'settings.service-unavailable',
                  'Settings are unavailable right now. Please try again.',
                )}
              </p>
              <Button onClick={() => retryService()}>{t('settings.service-retry', 'Retry')}</Button>
            </div>
          )}

          {/* Updates Card */}
          <Card className="shadow-none">
            <CardHeader className="bg-band rounded-[15px] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <CardTitle className="flex items-center gap-2">
                    <RefreshCw className="text-primary size-4" aria-hidden="true" />
                    {t('update.title')}
                  </CardTitle>
                  <CardDescription>
                    {t('settings.version')}: v{appVersion || t('common.unknown')}
                    {updateCheckStatus ? ` — ${updateCheckStatus}` : ''}
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isCheckingUpdates}
                  onClick={handleCheckForUpdates}
                >
                  <RefreshCw className={`h-4 w-4 ${isCheckingUpdates ? 'animate-spin' : ''}`} />
                  <span>{isCheckingUpdates ? t('update.checking') : t('update.checkNow')}</span>
                </Button>
              </div>
            </CardHeader>
          </Card>

          <Card className="shadow-none">
            <CardHeader className="bg-band mb-4 rounded-t-[15px] border-b-2 p-4">
              <CardTitle className="flex items-center gap-2">
                <Palette className="text-warning size-4" aria-hidden="true" />
                {t('settings.appearance.title')}
              </CardTitle>
              <CardDescription>{t('settings.appearance.description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 p-4 pt-0">
              <div className="flex items-center justify-between space-x-2">
                <div className="space-y-1">
                  <Label htmlFor="dark-mode">{t('settings.darkMode')}</Label>
                  <p className="text-muted-foreground text-sm">
                    {t('settings.darkModeDescription')}
                  </p>
                </div>
                <Switch
                  id="dark-mode"
                  checked={theme === 'dark'}
                  onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
                />
              </div>

              <DesktopAppearanceSettings />
            </CardContent>
          </Card>

          {/* Account Settings Card */}
          <Card className="shadow-none">
            <CardHeader className="bg-band mb-4 rounded-t-[15px] border-b-2 p-4">
              <CardTitle className="flex items-center gap-2">
                <Users className="text-info size-4" aria-hidden="true" />
                {t('settings.account.title')}
              </CardTitle>
              <CardDescription>{t('settings.account.description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 p-4 pt-0">
              {/* Auto Refresh Quota */}
              <div className="flex items-center justify-between gap-4 py-3">
                <div className="space-y-1">
                  <Label>{t('settings.account.auto_refresh')}</Label>
                  <p className="text-muted-foreground text-xs">
                    {t('settings.account.auto_refresh_desc')}
                  </p>
                </div>
                <Switch
                  checked={config?.auto_refresh || false}
                  onCheckedChange={async (checked) => {
                    if (config) {
                      await saveConfig({ ...config, auto_refresh: checked });
                    }
                  }}
                />
              </div>

              {/* Auto Sync Account */}
              <div className="flex items-center justify-between gap-4 py-3">
                <div className="space-y-1">
                  <Label>{t('settings.account.auto_sync')}</Label>
                  <p className="text-muted-foreground text-xs">
                    {t('settings.account.auto_sync_desc')}
                  </p>
                </div>
                <Switch
                  checked={config?.auto_sync || false}
                  onCheckedChange={async (checked) => {
                    if (config) {
                      await saveConfig({ ...config, auto_sync: checked });
                    }
                  }}
                />
              </div>

              <details className="border-t pt-4">
                <summary className="focus-visible:ring-ring cursor-default rounded-sm text-sm font-medium focus-visible:ring-2 focus-visible:outline-none">
                  {t('settings.account.client-setup')}
                </summary>
                <p className="text-muted-foreground mt-1 text-xs">
                  {t('settings.account.client-setup-description')}
                </p>
                <fieldset disabled={!serviceAvailable} className="mt-4 space-y-4">
                  <div className="space-y-2 rounded-lg border p-4">
                    <div className="space-y-1">
                      <Label htmlFor="antigravity-executable">
                        {t('settings.account.antigravity_executable')}
                      </Label>
                      <p className="text-muted-foreground text-xs">
                        {t('settings.account.antigravity_executable_desc')}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Input
                        id="antigravity-executable"
                        value={antigravityExecutable}
                        placeholder={t('settings.account.antigravity_executable_placeholder')}
                        onChange={(event) => setAntigravityExecutable(event.target.value)}
                        onBlur={() => saveAntigravityExecutable(antigravityExecutable)}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={handleSelectAntigravityExecutable}
                        aria-label={t('settings.account.choose-file')}
                      >
                        <FolderOpen className="h-4 w-4" />
                      </Button>
                      {antigravityExecutable && (
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => saveAntigravityExecutable('')}
                          aria-label={t('settings.account.clear-field')}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3 rounded-lg border p-4">
                    <div className="space-y-1">
                      <Label htmlFor="antigravity-cli-executable">
                        {t('settings.account.antigravity_cli_executable')}
                      </Label>
                      <p className="text-muted-foreground text-xs">
                        {t('settings.account.antigravity_cli_executable_desc')}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Input
                        id="antigravity-cli-executable"
                        value={antigravityCliExecutable}
                        placeholder={t('settings.account.antigravity_cli_executable_placeholder')}
                        onChange={(event) => setAntigravityCliExecutable(event.target.value)}
                        onBlur={() => saveAntigravityCliExecutable(antigravityCliExecutable)}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isDetectingAgy}
                        onClick={handleDetectAntigravityCliExecutable}
                      >
                        {isDetectingAgy ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <RefreshCw className="mr-2 h-4 w-4" />
                        )}
                        {t('settings.account.detect_antigravity_cli')}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={handleSelectAntigravityCliExecutable}
                        aria-label={t('settings.account.choose-file')}
                      >
                        <FolderOpen className="h-4 w-4" />
                      </Button>
                      {antigravityCliExecutable && (
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => saveAntigravityCliExecutable('')}
                          aria-label={t('settings.account.clear-field')}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    <div className="bg-muted/50 flex items-center justify-between gap-4 rounded-md p-3">
                      <p className="text-muted-foreground text-xs">
                        {t('settings.account.agy_patch_desc')}
                      </p>
                      <Button
                        type="button"
                        disabled={!antigravityCliExecutable.trim() || isPatchingAgy}
                        onClick={handlePatchAgyBinary}
                      >
                        {isPatchingAgy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {t('settings.account.agy_patch_action')}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2 rounded-lg border p-4">
                    <div className="space-y-1">
                      <Label htmlFor="antigravity-args">
                        {t('settings.account.antigravity_args')}
                      </Label>
                      <p className="text-muted-foreground text-xs">
                        {t('settings.account.antigravity_args_desc')}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Input
                        id="antigravity-args"
                        value={antigravityArgs}
                        placeholder={t('settings.account.antigravity_args_placeholder')}
                        onChange={(event) => setAntigravityArgs(event.target.value)}
                        onBlur={() => saveAntigravityArgs(antigravityArgs)}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleDetectAntigravityArgs}
                        className="shrink-0"
                      >
                        {t('settings.account.detect_antigravity_args')}
                      </Button>
                      {antigravityArgs && (
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => saveAntigravityArgs('')}
                          aria-label={t('settings.account.clear-field')}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </fieldset>
              </details>
            </CardContent>
          </Card>

          {isAutoStartSupported && (
            <Card className="shadow-none">
              <CardHeader className="p-4">
                <CardTitle>{t('settings.startup.title')}</CardTitle>
                <CardDescription>{t('settings.startup.description')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 p-4 pt-0">
                <div className="flex items-center justify-between gap-4 py-3">
                  <div className="space-y-1">
                    <Label>{t('settings.startup.auto_startup')}</Label>
                    <p className="text-muted-foreground text-xs">
                      {t('settings.startup.auto_startup_desc')}
                    </p>
                  </div>
                  <Switch
                    checked={config?.auto_startup || false}
                    onCheckedChange={async (checked) => {
                      if (config) {
                        await saveConfig({ ...config, auto_startup: checked });
                      }
                    }}
                  />
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <div className="space-y-1">
                    <Label>{t('settings.startup.start_in_tray')}</Label>
                    <p className="text-muted-foreground text-xs">
                      {t('settings.startup.start_in_tray_desc')}
                    </p>
                  </div>
                  <Switch
                    checked={config?.start_in_tray || false}
                    disabled={!config?.auto_startup}
                    onCheckedChange={async (checked) => {
                      if (config) {
                        await saveConfig({ ...config, start_in_tray: checked });
                      }
                    }}
                  />
                </div>
                {isMac && (
                  <p className="text-muted-foreground text-xs">
                    {t('settings.startup.macos_hint')}
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

export const Route = createFileRoute('/settings')({
  component: SettingsPage,
});
