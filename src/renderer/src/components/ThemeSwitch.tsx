import { useTheme } from '../theme/ThemeProvider';

/** Drive-mode selector: one pill per theme, like a mode dial on the wheel. */
export function ThemeSwitch() {
  const { theme, themes, setThemeId } = useTheme();
  return (
    <div className="mode-pills" role="radiogroup" aria-label="Drive mode / theme">
      {themes.map((t) => (
        <button
          key={t.id}
          type="button"
          role="radio"
          aria-checked={t.id === theme.id}
          title={t.name}
          className={`pill${t.id === theme.id ? ' active' : ''}`}
          onClick={() => setThemeId(t.id)}
        >
          {t.modeLabel}
        </button>
      ))}
    </div>
  );
}
