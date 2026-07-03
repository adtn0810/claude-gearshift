import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { THEMES, type ThemeConfig } from './themes';

const STORAGE_KEY = 'gearshift.theme';
const DEFAULT_THEME = THEMES[0] as ThemeConfig;

interface ThemeContextValue {
  theme: ThemeConfig;
  themes: readonly ThemeConfig[];
  setThemeId: (id: string) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const kebab = (s: string): string => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/** Writes every theme token to CSS variables on <html> (--gs-*). */
function applyTheme(theme: ThemeConfig): void {
  const root = document.documentElement;
  for (const [key, value] of Object.entries(theme.colors)) {
    root.style.setProperty(`--gs-${kebab(key)}`, value);
  }
  for (const [key, value] of Object.entries(theme.fonts)) {
    root.style.setProperty(`--gs-font-${kebab(key)}`, value);
  }
  root.style.setProperty('--gs-tex-background', theme.textures.backgroundCss);
  root.style.setProperty('--gs-tex-gate-plate', theme.textures.gatePlateCss);
  root.style.setProperty('--gs-tex-knob', theme.textures.knobCss);
  root.dataset.gsTheme = theme.id;
}

function initialThemeId(): string {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved !== null && THEMES.some((t) => t.id === saved)) return saved;
  } catch {
    // storage unavailable — fall through to default
  }
  return DEFAULT_THEME.id;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeIdState] = useState<string>(initialThemeId);

  const theme = useMemo<ThemeConfig>(
    () => THEMES.find((t) => t.id === themeId) ?? DEFAULT_THEME,
    [themeId],
  );

  useLayoutEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const setThemeId = useCallback((id: string) => {
    setThemeIdState(id);
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // storage unavailable — selection lives for this session only
    }
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, themes: THEMES, setThemeId }),
    [theme, setThemeId],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (ctx === null) {
    throw new Error('useTheme must be used inside <ThemeProvider>');
  }
  return ctx;
}
