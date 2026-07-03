import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { UsageStats } from '../shared/types';

const SCAN_INTERVAL_MS = 2500;
const CONTEXT_LIMIT_1M = 1_000_000;
const CONTEXT_LIMIT_DEFAULT = 200_000;

type UsageListener = (stats: UsageStats | null) => void;

interface ParsedUsageLine {
  model: string | null;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheCreationTokens: number;
}

/**
 * Polls `~/.claude/projects/**\/*.jsonl` for the most recently updated
 * transcript file and derives context/session token usage from it so the
 * renderer's tachometer can reflect roughly-live usage.
 */
export class UsageMonitor {
  private projectsDir: string;
  private timer: NodeJS.Timeout | null = null;
  private listeners: Set<UsageListener> = new Set();
  private latestStats: UsageStats | null = null;
  private trackedFile: string | null = null;
  private trackedMtimeMs = 0;

  constructor(baseDir: string = os.homedir()) {
    this.projectsDir = path.join(baseDir, '.claude', 'projects');
  }

  start(): void {
    if (this.timer) return;
    // Assign the interval handle before the first scan runs so that a
    // listener calling stop() synchronously (e.g. during that first scan)
    // can actually cancel it, rather than racing an unset `this.timer`.
    this.timer = setInterval(() => {
      void this.scan();
    }, SCAN_INTERVAL_MS);
    void this.scan();
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  onUpdate(cb: UsageListener): void {
    this.listeners.add(cb);
  }

  current(): UsageStats | null {
    return this.latestStats;
  }

  private emit(stats: UsageStats | null): void {
    this.latestStats = stats;
    for (const listener of this.listeners) listener(stats);
  }

  private async scan(): Promise<void> {
    try {
      const latestFile = this.findLatestJsonlFile(this.projectsDir);
      if (!latestFile) {
        this.trackedFile = null;
        this.trackedMtimeMs = 0;
        this.emit(null);
        return;
      }

      const mtimeMs = fs.statSync(latestFile).mtimeMs;
      if (latestFile === this.trackedFile && mtimeMs === this.trackedMtimeMs) {
        // No change since the last scan; nothing new to compute.
        return;
      }

      const stats = this.parseFile(latestFile);
      this.trackedFile = latestFile;
      this.trackedMtimeMs = mtimeMs;
      this.emit(stats);
    } catch {
      this.emit(null);
    }
  }

  /**
   * Recursively walks `dir` for `*.jsonl` files and returns the path of the
   * most recently modified one, or null if the directory doesn't exist or
   * contains none.
   */
  private findLatestJsonlFile(dir: string): string | null {
    if (!fs.existsSync(dir)) return null;

    let latestPath: string | null = null;
    let latestMtimeMs = -Infinity;

    const walk = (current: string): void => {
      let entries: fs.Dirent[];
      try {
        entries = fs.readdirSync(current, { withFileTypes: true });
      } catch {
        return;
      }

      for (const entry of entries) {
        const fullPath = path.join(current, entry.name);
        if (entry.isDirectory()) {
          walk(fullPath);
        } else if (entry.isFile() && entry.name.endsWith('.jsonl')) {
          try {
            const mtimeMs = fs.statSync(fullPath).mtimeMs;
            if (mtimeMs > latestMtimeMs) {
              latestMtimeMs = mtimeMs;
              latestPath = fullPath;
            }
          } catch {
            // Skip files that disappear or fail to stat mid-scan.
          }
        }
      }
    };

    walk(dir);
    return latestPath;
  }

  /**
   * Parses a single transcript file: sums input/output tokens across every
   * parsable usage line, and finds the latest assistant usage line (scanning
   * from the end) to derive context window occupancy.
   */
  private parseFile(filePath: string): UsageStats {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');

    let sessionInputTokens = 0;
    let sessionOutputTokens = 0;
    let latestUsage: ParsedUsageLine | null = null;

    // Sum session totals over every line (order doesn't matter for sums).
    for (const line of lines) {
      const parsed = this.parseUsageLine(line);
      if (!parsed) continue;
      sessionInputTokens += parsed.inputTokens;
      sessionOutputTokens += parsed.outputTokens;
    }

    // Walk from the end to find the latest line with usage for context calc.
    for (let i = lines.length - 1; i >= 0; i--) {
      const parsed = this.parseUsageLine(lines[i]);
      if (parsed) {
        latestUsage = parsed;
        break;
      }
    }

    const contextTokens = latestUsage
      ? latestUsage.inputTokens + latestUsage.cacheReadTokens + latestUsage.cacheCreationTokens
      : 0;
    const is1m = !!latestUsage?.model && latestUsage.model.toLowerCase().includes('[1m]');
    const contextLimit = is1m ? CONTEXT_LIMIT_1M : CONTEXT_LIMIT_DEFAULT;
    const contextPct = Math.min(100, (contextTokens / contextLimit) * 100);

    return {
      contextTokens,
      contextLimit,
      contextPct,
      sessionInputTokens,
      sessionOutputTokens,
      sourceFile: filePath,
      updatedAt: Date.now(),
    };
  }

  /**
   * Parses a single JSONL line and extracts usage info if it's an assistant
   * message carrying a `message.usage` object. Returns null for anything
   * malformed or lacking usage data; never throws.
   */
  private parseUsageLine(line: string): ParsedUsageLine | null {
    const trimmed = line.trim();
    if (!trimmed) return null;

    try {
      const json = JSON.parse(trimmed);
      const usage = json?.message?.usage;
      if (!usage || typeof usage !== 'object') return null;

      const model: string | null = json?.message?.model ?? json?.model ?? null;

      return {
        model,
        inputTokens: Number(usage.input_tokens) || 0,
        outputTokens: Number(usage.output_tokens) || 0,
        cacheReadTokens: Number(usage.cache_read_input_tokens) || 0,
        cacheCreationTokens: Number(usage.cache_creation_input_tokens) || 0,
      };
    } catch {
      return null;
    }
  }
}
