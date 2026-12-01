import { ipcRenderer, contextBridge, webFrame, type IpcRendererEvent } from 'electron';
import {
  isDesktopZoom,
  isDesktopZoomCommand,
  type DesktopZoomCommand,
} from './modules/app-shell/desktop-appearance';
import type { RendererPerformanceSnapshot } from './modules/app-shell/performance-recorder/types';
import { IPC_CHANNELS } from './shared/constants';

window.addEventListener('message', (event) => {
  if (event.data === IPC_CHANNELS.START_ORPC_SERVER) {
    const [serverPort] = event.ports;

    ipcRenderer.postMessage(IPC_CHANNELS.START_ORPC_SERVER, null, [serverPort]);
  }
});

const electronBridge = {
  getObservabilityConfig: () => {
    return ipcRenderer.invoke(IPC_CHANNELS.GET_OBSERVABILITY_CONFIG);
  },
  setDesktopZoom: (level: unknown) => {
    if (!isDesktopZoom(level)) {
      throw new RangeError('Unsupported desktop zoom level.');
    }
    webFrame.setZoomFactor(level / 100);
  },
  onDesktopZoomCommand: (callback: (command: DesktopZoomCommand) => void) => {
    const handler = (_event: IpcRendererEvent, command: unknown) => {
      if (isDesktopZoomCommand(command)) {
        callback(command);
      }
    };
    ipcRenderer.on(IPC_CHANNELS.DESKTOP_ZOOM_COMMAND, handler);
    return () => ipcRenderer.off(IPC_CHANNELS.DESKTOP_ZOOM_COMMAND, handler);
  },
  onManualUpdateAvailable: (callback: (update: ManualUpdateInfo) => void) => {
    const handler = (_event: IpcRendererEvent, update: ManualUpdateInfo) => callback(update);
    ipcRenderer.on(IPC_CHANNELS.MANUAL_UPDATE_AVAILABLE, handler);
    ipcRenderer.send(IPC_CHANNELS.MANUAL_UPDATE_RENDERER_READY);
    return () => ipcRenderer.off(IPC_CHANNELS.MANUAL_UPDATE_AVAILABLE, handler);
  },
  checkForUpdates: () => {
    return ipcRenderer.invoke(IPC_CHANNELS.CHECK_FOR_UPDATES);
  },
  downloadUpdate: () => {
    return ipcRenderer.invoke(IPC_CHANNELS.DOWNLOAD_UPDATE);
  },
  installUpdate: () => {
    return ipcRenderer.invoke(IPC_CHANNELS.INSTALL_UPDATE);
  },
  dismissManualUpdate: (version: string) => {
    return ipcRenderer.invoke(IPC_CHANNELS.DISMISS_MANUAL_UPDATE, version);
  },
  openExternalUrl: (url: string) => {
    return ipcRenderer.invoke(IPC_CHANNELS.OPEN_EXTERNAL_URL, url);
  },
  ...(import.meta.env.ANTIGRAVITY_ENABLE_PERFORMANCE_RECORDER === '1'
    ? {
        startPerformanceRecording: (label: string) => {
          return ipcRenderer.invoke(IPC_CHANNELS.START_PERFORMANCE_RECORDING, label);
        },
        stopPerformanceRecording: (snapshot: RendererPerformanceSnapshot) => {
          return ipcRenderer.invoke(IPC_CHANNELS.STOP_PERFORMANCE_RECORDING, snapshot);
        },
      }
    : {}),
};

if (process.contextIsolated) {
  contextBridge.exposeInMainWorld('electron', electronBridge);
} else {
  window.electron = electronBridge;
}
