import os from 'node:os';
import * as pty from '@homebridge/node-pty-prebuilt-multiarch';
import type { IPty } from '@homebridge/node-pty-prebuilt-multiarch';

/**
 * When true, the Claude Code CLI is launched automatically inside the pty
 * shortly after it spawns, so the user lands directly in a `claude` session.
 */
const AUTO_LAUNCH_CLAUDE = true;

type DataListener = (data: string) => void;
type ExitListener = (exitCode: number, signal?: number) => void;

/**
 * Owns a single PowerShell pseudo-terminal that the renderer's xterm
 * instance is wired up to via IPC. Also responsible for driving the
 * Claude Code CLI's `/model` slash command when the user shifts gears.
 */
export class PtyManager {
  private ptyProcess: IPty;
  private dataListeners: Set<DataListener> = new Set();
  private exitListeners: Set<ExitListener> = new Set();

  constructor() {
    this.ptyProcess = pty.spawn('powershell.exe', ['-NoLogo'], {
      name: 'xterm-256color',
      cols: 80,
      rows: 30,
      cwd: os.homedir(),
      env: process.env as Record<string, string>,
    });

    this.ptyProcess.onData((data) => {
      for (const listener of this.dataListeners) listener(data);
    });

    this.ptyProcess.onExit(({ exitCode, signal }) => {
      for (const listener of this.exitListeners) listener(exitCode, signal);
    });

    if (AUTO_LAUNCH_CLAUDE) {
      setTimeout(() => {
        this.write('claude\r');
      }, 800);
    }
  }

  write(data: string): void {
    this.ptyProcess.write(data);
  }

  resize(cols: number, rows: number): void {
    if (cols <= 0 || rows <= 0) return;
    this.ptyProcess.resize(cols, rows);
  }

  kill(): void {
    this.ptyProcess.kill();
  }

  onData(cb: DataListener): void {
    this.dataListeners.add(cb);
  }

  onExit(cb: ExitListener): void {
    this.exitListeners.add(cb);
  }

  /**
   * Drives the Claude Code CLI's interactive `/model` picker: typing the
   * command first lets the CLI render its slash-command menu, then a short
   * delay lets that menu settle before Enter actually submits the choice.
   */
  setModel(modelArg: string): void {
    this.write(`/model ${modelArg}`);
    setTimeout(() => {
      this.write('\r');
    }, 200);
  }
}
