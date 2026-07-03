import { contextBridge, ipcRenderer } from 'electron';
import { IPC, type UsageStats } from '../shared/types';

interface PtyExitPayload {
  exitCode: number;
  signal?: number;
}

type Unsubscribe = () => void;

const gearshiftApi = {
  ptyWrite(data: string): void {
    ipcRenderer.send(IPC.PTY_WRITE, data);
  },

  ptyResize(cols: number, rows: number): void {
    ipcRenderer.send(IPC.PTY_RESIZE, cols, rows);
  },

  setModel(modelArg: string): void {
    ipcRenderer.send(IPC.MODEL_SET, modelArg);
  },

  getUsage(): Promise<UsageStats | null> {
    return ipcRenderer.invoke(IPC.USAGE_GET);
  },

  onPtyData(cb: (data: string) => void): Unsubscribe {
    const listener = (_event: Electron.IpcRendererEvent, data: string): void => cb(data);
    ipcRenderer.on(IPC.PTY_DATA, listener);
    return () => ipcRenderer.removeListener(IPC.PTY_DATA, listener);
  },

  onPtyExit(cb: (payload: PtyExitPayload) => void): Unsubscribe {
    const listener = (_event: Electron.IpcRendererEvent, payload: PtyExitPayload): void => cb(payload);
    ipcRenderer.on(IPC.PTY_EXIT, listener);
    return () => ipcRenderer.removeListener(IPC.PTY_EXIT, listener);
  },

  onUsage(cb: (stats: UsageStats | null) => void): Unsubscribe {
    const listener = (_event: Electron.IpcRendererEvent, stats: UsageStats | null): void => cb(stats);
    ipcRenderer.on(IPC.USAGE_UPDATE, listener);
    return () => ipcRenderer.removeListener(IPC.USAGE_UPDATE, listener);
  },
};

contextBridge.exposeInMainWorld('gearshift', gearshiftApi);

export type GearshiftApi = typeof gearshiftApi;
