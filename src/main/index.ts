import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';
import { PtyManager } from './pty';
import { UsageMonitor } from './usage';
import { IPC } from '../shared/types';

let mainWindow: BrowserWindow | null = null;
let ptyManager: PtyManager | null = null;
const usageMonitor = new UsageMonitor();

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1080,
    minHeight: 700,
    backgroundColor: '#0a0a0c',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const rendererUrl = process.env['ELECTRON_RENDERER_URL'];
  if (rendererUrl) {
    void mainWindow.loadURL(rendererUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  // Only spin up the pty once the page can actually receive its output, so
  // nothing written by the auto-launched `claude` session is lost.
  mainWindow.webContents.once('did-finish-load', () => {
    if (!mainWindow) return;

    ptyManager = new PtyManager();

    ptyManager.onData((data) => {
      mainWindow?.webContents.send(IPC.PTY_DATA, data);
    });

    ptyManager.onExit((exitCode, signal) => {
      mainWindow?.webContents.send(IPC.PTY_EXIT, { exitCode, signal });
    });

    usageMonitor.start();
  });

  mainWindow.on('closed', () => {
    ptyManager?.kill();
    ptyManager = null;
    usageMonitor.stop();
    mainWindow = null;
  });
}

usageMonitor.onUpdate((stats) => {
  mainWindow?.webContents.send(IPC.USAGE_UPDATE, stats);
});

ipcMain.on(IPC.PTY_WRITE, (_event, data: string) => {
  ptyManager?.write(data);
});

ipcMain.on(IPC.PTY_RESIZE, (_event, cols: number, rows: number) => {
  ptyManager?.resize(cols, rows);
});

ipcMain.on(IPC.MODEL_SET, (_event, modelArg: string) => {
  ptyManager?.setModel(modelArg);
});

ipcMain.handle(IPC.USAGE_GET, () => {
  return usageMonitor.current();
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
