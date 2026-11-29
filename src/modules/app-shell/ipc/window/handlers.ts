import { app } from 'electron';
import { os } from '@orpc/server';
import { ipcContext } from '@/ipc/context';
import { logger } from '@/shared/logging/logger';
import { restoreExistingWindow } from '@/modules/app-shell/utils/windowActivation';

export const minimizeWindow = os.use(ipcContext.mainWindowContext).handler(({ context }) => {
  const { window } = context;

  window.minimize();
});

export const maximizeWindow = os.use(ipcContext.mainWindowContext).handler(({ context }) => {
  const { window } = context;

  if (window.isMaximized()) {
    window.unmaximize();
  } else {
    window.maximize();
  }
  return { maximized: window.isMaximized() };
});

export const isWindowMaximized = os.use(ipcContext.mainWindowContext).handler(({ context }) => {
  return { maximized: context.window.isMaximized() };
});

export const closeWindow = os.use(ipcContext.mainWindowContext).handler(({ context }) => {
  logger.info('IPC: closeWindow called');
  const { window } = context;

  window.close();
});

export const showMainWindow = os.use(ipcContext.mainWindowContext).handler(({ context }) => {
  restoreExistingWindow(context.window);
});

export const quitApp = os.handler(() => {
  logger.info('IPC: quitApp called');
  app.quit();
});
