import { useEffect, useState } from 'react';
import { Copy, Minus, Square, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { ipc } from '@/ipc/manager';

export function useWindowMaximized() {
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    let active = true;
    ipc.client.window
      .isWindowMaximized()
      .then((res) => {
        if (active) setIsMaximized(res.maximized);
      })
      .catch(() => {});

    const onResize = () => {
      ipc.client.window
        .isWindowMaximized()
        .then((res) => {
          if (active) setIsMaximized(res.maximized);
        })
        .catch(() => {});
    };

    const onCustomToggle = (event: Event) => {
      const detail = (event as CustomEvent<boolean>).detail;
      if (typeof detail === 'boolean') {
        setIsMaximized(detail);
      }
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('vitanti:window-maximized', onCustomToggle);
    return () => {
      active = false;
      window.removeEventListener('resize', onResize);
      window.removeEventListener('vitanti:window-maximized', onCustomToggle);
    };
  }, []);

  const toggleMaximize = async () => {
    const res = await ipc.client.window.maximizeWindow();
    setIsMaximized(res.maximized);
    window.dispatchEvent(new CustomEvent('vitanti:window-maximized', { detail: res.maximized }));
  };

  return { isMaximized, toggleMaximize };
}

export function WindowControls() {
  const { t } = useTranslation();
  const { isMaximized, toggleMaximize } = useWindowMaximized();

  return (
    <div
      className="flex items-center gap-1.5"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
    >
      <Button
        type="button"
        variant="outline"
        size="icon-xs"
        onClick={() => ipc.client.window.minimizeWindow()}
        title={t('cozy.minimize')}
        aria-label={t('cozy.minimize')}
      >
        <Minus className="h-3.5 w-3.5" />
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon-xs"
        onClick={toggleMaximize}
        title={isMaximized ? t('cozy.restore') : t('cozy.maximize')}
        aria-label={isMaximized ? t('cozy.restore') : t('cozy.maximize')}
      >
        {isMaximized ? <Copy className="h-3 w-3" /> : <Square className="h-3 w-3" />}
      </Button>
      <Button
        type="button"
        variant="destructive"
        size="icon-xs"
        onClick={() => ipc.client.window.closeWindow()}
        title={t('cozy.hideToTray')}
        aria-label={t('cozy.hideToTray')}
      >
        <X className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
