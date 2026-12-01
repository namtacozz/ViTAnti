import { app } from 'electron';
import path from 'node:path';

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
if (isDev) {
  app.setName('ViTAnti Dev');
  if (!process.env.AGM_DIAGNOSTIC_DIRECTORY) {
    app.setPath('userData', path.join(app.getPath('appData'), 'ViTAnti Dev'));
  }
}
