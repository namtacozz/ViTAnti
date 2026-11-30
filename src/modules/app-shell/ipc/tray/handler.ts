import { app, BrowserWindow, Tray, nativeImage, screen } from 'electron';
import path from 'path';
import type { CloudAccountView } from '@/modules/cloud-account/services/cloud-account-view';
import { getCloudAccountAdapter } from '@/modules/cloud-account/ipc/cloud-account-adapter';
import { logger } from '@/shared/logging/logger';
import { restoreExistingWindow } from '../../utils/windowActivation';
import { configureTrayIcon, resolveTrayIconPath } from './icon';

type TrayAccount = Pick<CloudAccountView, 'email' | 'quota'>;
let tray: Tray | null = null;
let trayPopupWindow: BrowserWindow | null = null;
let globalMainWindow: BrowserWindow | null = null;
let lastAccount: TrayAccount | null = null;
let lastLanguage = 'en';
let onQuitRequested: (() => void | Promise<void>) | null = null;
let accountReadVersion = 0;
let lastPopupBlurAt = 0;

const TRAY_POPUP_WIDTH = 248;
const TRAY_POPUP_HEIGHT = 172;

export function isTrayReady(): boolean {
  return tray !== null;
}

export function getTrayPopupWebContentsId(): number | null {
  return trayPopupWindow && !trayPopupWindow.isDestroyed()
    ? trayPopupWindow.webContents.id
    : null;
}

export function setTrayMainWindow(mainWindow: BrowserWindow | null): void {
  globalMainWindow = mainWindow;
}

function getOrCreateTrayPopup(): BrowserWindow {
  if (trayPopupWindow && !trayPopupWindow.isDestroyed()) {
    return trayPopupWindow;
  }

  const inDevelopment = process.env.NODE_ENV === 'development';
  const preload = path.join(__dirname, 'preload.js');

  const popup = new BrowserWindow({
    width: TRAY_POPUP_WIDTH,
    height: TRAY_POPUP_HEIGHT,
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: true,
    webPreferences: {
      zoomFactor: 1,
      devTools: inDevelopment,
      sandbox: true,
      webviewTag: false,
      webSecurity: !inDevelopment,
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInSubFrames: false,
      preload,
    },
  });

  popup.on('blur', () => {
    if (!popup.isDestroyed() && popup.isVisible()) {
      lastPopupBlurAt = Date.now();
      popup.hide();
    }
  });

  if (inDevelopment && typeof MAIN_WINDOW_VITE_DEV_SERVER_URL === 'string' && MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    const devUrl = new URL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
    devUrl.searchParams.set('tray', '1');
    popup.loadURL(devUrl.toString());
  } else {
    popup.loadFile(path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`), {
      search: 'tray=1',
    });
  }

  trayPopupWindow = popup;
  return popup;
}

function toggleCozyTrayMenu(currentTray: Tray): void {
  const popup = getOrCreateTrayPopup();
  if (popup.isVisible()) {
    popup.hide();
    return;
  }
  if (Date.now() - lastPopupBlurAt < 250) {
    return;
  }

  const trayBounds = currentTray.getBounds();
  const cursor = screen.getCursorScreenPoint();
  const anchor = trayBounds.width > 0 ? { x: trayBounds.x + trayBounds.width / 2, y: trayBounds.y } : cursor;
  const display = screen.getDisplayNearestPoint(anchor);
  const workArea = display.workArea;

  const x = Math.min(
    Math.max(workArea.x + 8, Math.round(anchor.x - TRAY_POPUP_WIDTH / 2)),
    workArea.x + workArea.width - TRAY_POPUP_WIDTH - 8,
  );
  const y = Math.min(
    Math.max(workArea.y + 8, anchor.y - TRAY_POPUP_HEIGHT - 8),
    workArea.y + workArea.height - TRAY_POPUP_HEIGHT - 8,
  );

  popup.setPosition(x, y, false);
  popup.show();
  popup.focus();
}

export function initTray(
  mainWindow: BrowserWindow,
  quitHandler?: () => void | Promise<void>,
): boolean {
  destroyTray();
  globalMainWindow = mainWindow;
  onQuitRequested = quitHandler ?? null;

  try {
    const iconPath = resolveTrayIconPath({
      inDevelopment: process.env.NODE_ENV === 'development',
      platform: process.platform,
      cwd: process.cwd(),
      resourcesPath: process.resourcesPath,
    });
    const icon = nativeImage.createFromPath(iconPath);
    if (icon.isEmpty()) {
      throw new Error(`Tray icon not found or invalid at path: ${iconPath}`);
    }

    configureTrayIcon(icon, process.platform);
    const createdTray = new Tray(icon);
    tray = createdTray;
    createdTray.setToolTip('ViTAnti');

    createdTray.on('click', () => {
      toggleCozyTrayMenu(createdTray);
    });

    createdTray.on('right-click', () => {
      toggleCozyTrayMenu(createdTray);
    });

    createdTray.on('double-click', () => {
      if (trayPopupWindow && !trayPopupWindow.isDestroyed() && trayPopupWindow.isVisible()) {
        trayPopupWindow.hide();
      }
      const window = globalMainWindow;
      if (!window || window.isDestroyed()) {
        return;
      }
      if (window.isVisible() && !window.isMinimized()) {
        window.hide();
      } else {
        restoreExistingWindow(window);
      }
    });
  } catch (error) {
    logger.error('Failed to initialize tray', error);
    destroyTray();
    return false;
  }

  refreshTrayAccount();
  return true;
}

/** Reconcile a presentation hint against the selected owner's current Classic snapshot. */
export async function refreshTrayAccount(): Promise<void> {
  const currentTray = tray;
  if (!currentTray) {
    return;
  }
  const adapter = getCloudAccountAdapter();
  const version = ++accountReadVersion;
  try {
    const accounts = await adapter.listViews();
    if (
      tray !== currentTray ||
      version !== accountReadVersion ||
      adapter !== getCloudAccountAdapter()
    ) {
      return;
    }
    const account = accounts.find((item) => item.is_active_classic) ?? null;
    lastAccount = account;
  } catch (error) {
    logger.warn('Failed to refresh current Classic account in tray', error);
  }
}

export function setTrayLanguage(lang: string): void {
  lastLanguage = lang;
  void lastLanguage;
  void lastAccount;
  void onQuitRequested;
}

export function destroyTray(): void {
  const currentTray = tray;
  tray = null;
  lastAccount = null;
  onQuitRequested = null;
  if (trayPopupWindow && !trayPopupWindow.isDestroyed()) {
    try {
      trayPopupWindow.destroy();
    } catch (error) {
      logger.error('Failed to destroy tray popup window', error);
    }
  }
  trayPopupWindow = null;
  if (currentTray) {
    try {
      currentTray.destroy();
    } catch (error) {
      logger.error('Failed to destroy tray', error);
    }
  }
}
