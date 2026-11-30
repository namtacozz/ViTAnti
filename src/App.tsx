import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { syncWithLocalTheme } from '@/modules/app-shell/actions/theme';
import { DesktopAppearanceProvider } from '@/modules/app-shell/components/DesktopAppearanceProvider';
import { RouterProvider } from '@tanstack/react-router';
import { router } from './modules/app-shell/routing/routes';
import './localization/i18n';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/components/shared/theme-provider';
import { AppToaster } from '@/modules/app-shell/components/AppToaster';
import { LOCAL_STORAGE_KEYS } from '@/shared/constants';
import { ManualUpdateNotification } from '@/modules/app-shell/components/ManualUpdateNotification';
import { CozyTrayMenu } from '@/components/layout/CozyTrayMenu';

const isTrayPopup =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tray') === '1';

function AppContent() {
  useEffect(() => {
    syncWithLocalTheme();
  }, []);

  if (isTrayPopup) {
    return <CozyTrayMenu />;
  }

  return <RouterProvider router={router} />;
}

function App() {
  return <AppContent />;
}

const queryClient = new QueryClient();

const root = createRoot(document.getElementById('app')!);
root.render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider storageKey={LOCAL_STORAGE_KEYS.THEME} defaultTheme="system">
        <DesktopAppearanceProvider>
          <App />
        </DesktopAppearanceProvider>
        {!isTrayPopup && <ManualUpdateNotification />}
        <AppToaster />
      </ThemeProvider>
    </QueryClientProvider>
  </React.StrictMode>,
);
