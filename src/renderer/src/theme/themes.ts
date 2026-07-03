/**
 * Gearshift theming system. Every visual token — color, font stack, texture —
 * lives here. Components read CSS variables written by ThemeProvider and
 * never hardcode colors, so adding a fourth theme means adding one object.
 */

export interface XtermPalette {
  background: string;
  foreground: string;
  cursor: string;
  selectionBackground: string;
  black: string;
  red: string;
  green: string;
  yellow: string;
  blue: string;
  magenta: string;
  cyan: string;
  white: string;
  brightBlack: string;
  brightRed: string;
  brightGreen: string;
  brightYellow: string;
  brightBlue: string;
  brightMagenta: string;
  brightCyan: string;
  brightWhite: string;
}

export interface ThemeColors {
  background: string;
  surface: string;
  bezel: string;
  accent: string;
  accentSoft: string;
  danger: string;
  textPrimary: string;
  textSecondary: string;
  gaugeFace: string;
  gaugeTick: string;
  gaugeNumeral: string;
  needle: string;
  redline: string;
  lcdText: string;
  lcdBg: string;
  knobBase: string;
  knobStitch: string;
  gatePlate: string;
  gateSlot: string;
}

export interface ThemeFonts {
  display: string;
  numeric: string;
  mono: string;
  body: string;
}

export interface ThemeTextures {
  /** background-image stack for the app backdrop. */
  backgroundCss: string;
  /** background-image stack for the shifter gate plate. */
  gatePlateCss: string;
  /** background-image stack for the shift knob. */
  knobCss: string;
}

export interface ThemeConfig {
  id: string;
  name: string;
  /** Short label for the drive-mode pill selector. */
  modeLabel: string;
  /** Optional CJK companion rendered beside the wordmark. */
  wordmarkCjk?: string;
  colors: ThemeColors;
  fonts: ThemeFonts;
  textures: ThemeTextures;
  xterm: XtermPalette;
}

const MONO = `'Cascadia Mono', Consolas, 'Courier New', monospace`;

export const THEMES: ThemeConfig[] = [
  // ── 1. PORSCHE SPORT ─ 911 GT3 cockpit at night ────────────────────────
  {
    id: 'porsche-sport',
    name: 'Porsche Sport',
    modeLabel: 'SPORT',
    colors: {
      background: '#08080a',
      surface: '#101115',
      bezel: '#9aa0a8',
      accent: '#d5001c',
      accentSoft: 'rgba(213, 0, 28, 0.35)',
      danger: '#ff2b36',
      textPrimary: '#f2f3f5',
      textSecondary: '#8d939c',
      gaugeFace: '#101116',
      gaugeTick: '#e9ebef',
      gaugeNumeral: '#f4f5f7',
      needle: '#d5001c',
      redline: '#d5001c',
      lcdText: '#ffb42a',
      lcdBg: '#0b0804',
      knobBase: '#1c1613',
      knobStitch: '#d5001c',
      gatePlate: '#34373d',
      gateSlot: '#08090b',
    },
    fonts: {
      display: `'Bahnschrift', 'Segoe UI', sans-serif`,
      numeric: `'Bahnschrift', 'Segoe UI', sans-serif`,
      mono: MONO,
      body: `'Segoe UI', sans-serif`,
    },
    textures: {
      // Carbon-fiber twill: checker base + two offset diagonal fiber sheens.
      backgroundCss: [
        `radial-gradient(ellipse at 50% -10%, rgba(255,255,255,0.05), transparent 55%)`,
        `repeating-linear-gradient(45deg, rgba(255,255,255,0.045) 0px, rgba(255,255,255,0.045) 1px, transparent 1px, transparent 7px)`,
        `repeating-linear-gradient(-45deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 7px)`,
        `repeating-linear-gradient(0deg, rgba(0,0,0,0.42) 0px, rgba(0,0,0,0.42) 7px, transparent 7px, transparent 14px)`,
        `repeating-linear-gradient(90deg, #0a0a0d 0px, #0a0a0d 7px, #0e0f13 7px, #0e0f13 14px)`,
      ].join(', '),
      // Brushed stainless: fine horizontal grain over a steel sheen ramp.
      gatePlateCss: [
        `repeating-linear-gradient(92deg, rgba(255,255,255,0.07) 0px, rgba(255,255,255,0.07) 1px, rgba(0,0,0,0.07) 1px, rgba(0,0,0,0.07) 2px, transparent 2px, transparent 3px)`,
        `linear-gradient(155deg, #4b4f56 0%, #2c2f34 35%, #4e5259 62%, #212327 100%)`,
      ].join(', '),
      // Black leather: specular hotspot, shadowed underside, fine grain.
      knobCss: [
        `radial-gradient(circle at 32% 26%, rgba(255,255,255,0.22), transparent 45%)`,
        `radial-gradient(circle at 68% 78%, rgba(0,0,0,0.55), transparent 55%)`,
        `repeating-radial-gradient(circle at 50% 50%, rgba(255,255,255,0.02) 0px, rgba(255,255,255,0.02) 1px, transparent 1px, transparent 3px)`,
        `radial-gradient(circle at 50% 45%, #2c2420, #150f0c 75%)`,
      ].join(', '),
    },
    xterm: {
      background: '#0c0d10',
      foreground: '#e6e7ea',
      cursor: '#d5001c',
      selectionBackground: 'rgba(213, 0, 28, 0.30)',
      black: '#1a1c20',
      red: '#ff3b47',
      green: '#4fd67c',
      yellow: '#ffb42a',
      blue: '#5aa2ff',
      magenta: '#c678dd',
      cyan: '#4dc4c4',
      white: '#c8ccd2',
      brightBlack: '#565c66',
      brightRed: '#ff6b74',
      brightGreen: '#7ce6a0',
      brightYellow: '#ffcd66',
      brightBlue: '#8abdff',
      brightMagenta: '#d99eeb',
      brightCyan: '#7adcdc',
      brightWhite: '#f4f5f7',
    },
  },

  // ── 2. MINIMAL LIGHT ─ porcelain daylight cluster ──────────────────────
  {
    id: 'minimal-light',
    name: 'Minimal Light',
    modeLabel: 'PURE',
    colors: {
      background: '#f4f3f0',
      surface: '#fbfaf8',
      bezel: '#c9c7c2',
      accent: '#c81e1e',
      accentSoft: 'rgba(200, 30, 30, 0.16)',
      danger: '#c81e1e',
      textPrimary: '#26282b',
      textSecondary: '#82858a',
      gaugeFace: '#faf9f6',
      gaugeTick: '#33363a',
      gaugeNumeral: '#212326',
      needle: '#c81e1e',
      redline: '#c81e1e',
      lcdText: '#3c3f36',
      lcdBg: '#e8e6dc',
      knobBase: '#dedbd4',
      knobStitch: '#c81e1e',
      gatePlate: '#e4e2dd',
      gateSlot: '#c4c1ba',
    },
    fonts: {
      display: `'Bahnschrift Light', 'Bahnschrift', 'Segoe UI', sans-serif`,
      numeric: `'Bahnschrift', 'Segoe UI', sans-serif`,
      mono: MONO,
      body: `'Segoe UI', sans-serif`,
    },
    textures: {
      // Airy porcelain: top light-wash plus the faintest paper grain.
      backgroundCss: [
        `radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.9), transparent 65%)`,
        `repeating-linear-gradient(0deg, rgba(0,0,0,0.012) 0px, rgba(0,0,0,0.012) 1px, transparent 1px, transparent 4px)`,
      ].join(', '),
      // Clear-anodized aluminum: bright fine grain, gentle sheen.
      gatePlateCss: [
        `repeating-linear-gradient(92deg, rgba(255,255,255,0.55) 0px, rgba(255,255,255,0.55) 1px, rgba(0,0,0,0.03) 1px, rgba(0,0,0,0.03) 2px, transparent 2px, transparent 3px)`,
        `linear-gradient(160deg, #edebe6 0%, #d9d6d0 45%, #f0eee9 78%, #cfccc5 100%)`,
      ].join(', '),
      // Pale stitched leather over aluminum core.
      knobCss: [
        `radial-gradient(circle at 32% 26%, rgba(255,255,255,0.9), transparent 40%)`,
        `radial-gradient(circle at 70% 80%, rgba(0,0,0,0.16), transparent 60%)`,
        `radial-gradient(circle at 50% 45%, #eae7e1, #c8c4bc 78%)`,
      ].join(', '),
    },
    xterm: {
      background: '#fbfaf7',
      foreground: '#2b2d30',
      cursor: '#c81e1e',
      selectionBackground: 'rgba(200, 30, 30, 0.15)',
      black: '#3b3d40',
      red: '#c02323',
      green: '#207a3c',
      yellow: '#9a6a00',
      blue: '#1f5fbf',
      magenta: '#8f3f97',
      cyan: '#0d7d7d',
      white: '#d8d6d0',
      brightBlack: '#6f7277',
      brightRed: '#e04545',
      brightGreen: '#2f9e52',
      brightYellow: '#bd8a10',
      brightBlue: '#3f7fd9',
      brightMagenta: '#ad5cb5',
      brightCyan: '#199e9e',
      brightWhite: '#26282b',
    },
  },

  // ── 3. ORIENTAL LUXURY ─ ink, lacquer and gold foil ────────────────────
  {
    id: 'oriental-luxury',
    name: 'Oriental Luxury',
    modeLabel: '雅 LUXE',
    wordmarkCjk: '换挡',
    colors: {
      background: '#0b0b0d',
      surface: '#121013',
      bezel: '#c9a227',
      accent: '#c9a227',
      accentSoft: 'rgba(201, 162, 39, 0.30)',
      danger: '#d3403a',
      textPrimary: '#efe8d8',
      textSecondary: '#8f8874',
      gaugeFace: '#0e0d10',
      gaugeTick: '#d8c98f',
      gaugeNumeral: '#e9dcae',
      needle: '#e3b32f',
      redline: '#a3272d',
      lcdText: '#e8c96a',
      lcdBg: '#0d0a05',
      knobBase: '#181117',
      knobStitch: '#c9a227',
      gatePlate: '#1a171d',
      gateSlot: '#060507',
    },
    fonts: {
      display: `'Microsoft YaHei UI', 'Microsoft YaHei', SimHei, 'Bahnschrift', 'Segoe UI', sans-serif`,
      numeric: `'Bahnschrift', 'Microsoft YaHei UI', 'Segoe UI', sans-serif`,
      mono: MONO,
      body: `'Microsoft YaHei UI', 'Microsoft YaHei', 'Segoe UI', sans-serif`,
    },
    textures: {
      // Ink-black silk with faint crossing gold threads and a gold aura.
      backgroundCss: [
        `radial-gradient(ellipse at 50% 0%, rgba(201,162,39,0.07), transparent 55%)`,
        `repeating-linear-gradient(115deg, rgba(201,162,39,0.05) 0px, rgba(201,162,39,0.05) 1px, transparent 1px, transparent 16px)`,
        `repeating-linear-gradient(25deg, rgba(201,162,39,0.03) 0px, rgba(201,162,39,0.03) 1px, transparent 1px, transparent 22px)`,
      ].join(', '),
      // Black lacquer with drifting gold dust.
      gatePlateCss: [
        `radial-gradient(circle at 30% 18%, rgba(201,162,39,0.10), transparent 45%)`,
        `repeating-linear-gradient(115deg, rgba(201,162,39,0.05) 0px, rgba(201,162,39,0.05) 1px, transparent 1px, transparent 9px)`,
        `linear-gradient(160deg, #242030 0%, #141118 45%, #272231 75%, #0f0d13 100%)`,
      ].join(', '),
      // Dark rosewood-lacquer knob with warm highlight and gold flecks.
      knobCss: [
        `radial-gradient(circle at 32% 26%, rgba(255,235,180,0.18), transparent 42%)`,
        `radial-gradient(circle at 68% 78%, rgba(0,0,0,0.6), transparent 55%)`,
        `repeating-radial-gradient(circle at 50% 50%, rgba(201,162,39,0.05) 0px, rgba(201,162,39,0.05) 1px, transparent 1px, transparent 4px)`,
        `radial-gradient(circle at 50% 45%, #251b22, #0e0a10 78%)`,
      ].join(', '),
    },
    xterm: {
      background: '#0d0c0f',
      foreground: '#e6dcc0',
      cursor: '#c9a227',
      selectionBackground: 'rgba(201, 162, 39, 0.28)',
      black: '#1c1a1f',
      red: '#d3554f',
      green: '#7bb77a',
      yellow: '#d9b64e',
      blue: '#7d9cc0',
      magenta: '#b07aa8',
      cyan: '#7fb0a5',
      white: '#cfc5a8',
      brightBlack: '#5d5748',
      brightRed: '#e57d77',
      brightGreen: '#9fd39e',
      brightYellow: '#ecd287',
      brightBlue: '#a3bedd',
      brightMagenta: '#cda0c6',
      brightCyan: '#a5d0c6',
      brightWhite: '#f5efdd',
    },
  },
];
