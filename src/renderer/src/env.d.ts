import type { UsageStats } from '../../shared/types';

/** Bridge surface exposed by the Electron preload script. */
export interface GearshiftApi {
  ptyWrite(data: string): void;
  ptyResize(cols: number, rows: number): void;
  setModel(modelArg: string): void;
  getUsage(): Promise<UsageStats | null>;
  /** Subscribe to raw PTY output. Returns an unsubscribe function. */
  onPtyData(cb: (chunk: string) => void): () => void;
  /** Subscribe to PTY exit. Returns an unsubscribe function. */
  onPtyExit(cb: (code: number) => void): () => void;
  /** Subscribe to usage-stats updates. Returns an unsubscribe function. */
  onUsage(cb: (stats: UsageStats) => void): () => void;
}

declare global {
  interface Window {
    gearshift: GearshiftApi;
  }
}

export {};
