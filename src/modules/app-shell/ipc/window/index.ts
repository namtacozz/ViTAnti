import {
  closeWindow,
  isWindowMaximized,
  maximizeWindow,
  minimizeWindow,
  quitApp,
  showMainWindow,
} from './handlers';
import { os } from '@orpc/server';

export const window = os.router({
  minimizeWindow,
  maximizeWindow,
  isWindowMaximized,
  showMainWindow,
  closeWindow,
  quitApp,
});
