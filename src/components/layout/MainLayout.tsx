import React, { useRef } from 'react';
import { Outlet, useLocation } from '@tanstack/react-router';
import { RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useWindowMaximized } from '@/components/layout/WindowControls';
import { cn } from '@/shared/ui/utils';
import { ErrorBoundary } from 'react-error-boundary';
import { useToast } from '@/components/ui/use-toast';
import { getLocalizedErrorMessage } from '@/shared/utils/errorMessages';

export const MainLayout: React.FC = () => {
  const location = useLocation();
  const { t } = useTranslation();
  const { toast } = useToast();
  const hasShownRouteErrorToastRef = useRef(false);
  const { isMaximized } = useWindowMaximized();

  return (
    <div
      className={cn(
        'bg-background text-foreground flex h-screen flex-col overflow-hidden',
        !isMaximized && 'border-border rounded-[18px] border-[2.5px]',
      )}
    >
      <main data-slot="app-content" className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <ErrorBoundary
          resetKeys={[location.pathname]}
          onReset={() => {
            hasShownRouteErrorToastRef.current = false;
          }}
          onError={(error) => {
            if (hasShownRouteErrorToastRef.current) {
              return;
            }

            toast({
              error,
              title: t('error.generic'),
              description: getLocalizedErrorMessage(error, t),
              variant: 'destructive',
            });
            hasShownRouteErrorToastRef.current = true;
          }}
          fallbackRender={({ resetErrorBoundary }) => (
            <div className="mx-auto max-w-3xl p-6">
              <div className="rounded-lg border border-dashed p-8 text-center">
                <div className="text-lg font-semibold">{t('error.generic')}</div>
                <div className="text-muted-foreground mt-2 text-sm">{t('action.retry')}</div>
                <Button className="mt-4" variant="outline" onClick={resetErrorBoundary}>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  {t('action.retry')}
                </Button>
              </div>
            </div>
          )}
        >
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  );
};
