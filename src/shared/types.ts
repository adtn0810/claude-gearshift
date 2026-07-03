export type GearId = '1' | '2' | '3' | '4' | '5' | 'R';

export interface GearSpec {
  gear: GearId;
  modelArg: string;
  label: string;
}

export const GEARS: GearSpec[] = [
  { gear: '1', modelArg: 'haiku', label: 'Haiku 4.5' },
  { gear: '2', modelArg: 'haiku', label: 'Haiku 4.5' },
  { gear: '3', modelArg: 'sonnet[1m]', label: 'Sonnet 5 · 1M' },
  { gear: '4', modelArg: 'opus', label: 'Opus 4.8' },
  { gear: '5', modelArg: 'fable', label: 'Fable 5' },
  { gear: 'R', modelArg: 'default', label: 'Default' },
];

export interface UsageStats {
  contextTokens: number;
  contextLimit: number;
  contextPct: number;
  sessionInputTokens: number;
  sessionOutputTokens: number;
  sourceFile: string | null;
  updatedAt: number;
}

export const IPC = {
  PTY_DATA: 'gearshift:pty-data',
  PTY_EXIT: 'gearshift:pty-exit',
  PTY_WRITE: 'gearshift:pty-write',
  PTY_RESIZE: 'gearshift:pty-resize',
  MODEL_SET: 'gearshift:model-set',
  USAGE_UPDATE: 'gearshift:usage-update',
  USAGE_GET: 'gearshift:usage-get',
} as const;
