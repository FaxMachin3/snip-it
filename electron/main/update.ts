import { app, ipcMain } from 'electron';
import { autoUpdater } from 'electron-updater';
import { jsonStore } from './store';
import { trustedRenderer, validateStore } from './security';

// Registered once at app startup, independent of window recreation.
export function registerHandlers(getWindow: () => Electron.BrowserWindow | null, expected: string) {
  let downloading = false;
  let available = false;
  let downloaded = false;
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.allowDowngrade = false;
  autoUpdater.disableWebInstaller = true;
  const send = (channel: string, value?: unknown) => {
    const win = getWindow();
    if (win && !win.isDestroyed()) win.webContents.send(channel, value);
  };
  autoUpdater.on('update-available', info => {
    available = true;
    send('update-can-available', { update: true, version: app.getVersion(), newVersion: info.version });
  });
  autoUpdater.on('update-not-available', info => {
    available = false;
    send('update-can-available', { update: false, version: app.getVersion(), newVersion: info.version });
  });
  autoUpdater.on('download-progress', info => send('download-progress', {
    percent: info.percent, bytesPerSecond: info.bytesPerSecond, transferred: info.transferred, total: info.total
  }));
  autoUpdater.on('update-downloaded', () => { downloaded = true; downloading = false; send('update-downloaded'); });
  autoUpdater.on('error', () => {
    downloading = false;
    send('update-error', { message: 'Update unavailable. Try again later.', error: { message: 'Update unavailable.' } });
  });
  const handle = (channel: string, action: (...args: any[]) => unknown) => {
    ipcMain.handle(channel, (event, ...args) => {
      trustedRenderer(event, getWindow(), expected);
      return action(...args);
    });
  };
  handle('get-store', () => {
    const value = jsonStore.get('app-state');
    return value === undefined ? null : validateStore(value);
  });
  handle('set-store', (value: unknown) => { jsonStore.set('app-state', validateStore(value)); });
  handle('check-update', async () => {
    if (!app.isPackaged) return { error: { message: 'Updates are available in packaged builds only.' } };
    try { await autoUpdater.checkForUpdates(); return null; }
    catch { return { error: { message: 'Update unavailable. Try again later.' } }; }
  });
  handle('start-download', async () => {
    if (!app.isPackaged || !available || downloading || downloaded) return;
    downloading = true;
    try { await autoUpdater.downloadUpdate(); }
    catch { downloading = false; }
  });
  handle('quit-and-install', () => {
    if (!app.isPackaged || !downloaded) throw new Error('No verified update is ready');
    autoUpdater.quitAndInstall(false, true);
  });
}
