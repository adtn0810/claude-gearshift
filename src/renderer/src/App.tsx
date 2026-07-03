import { useCallback, useMemo, useState } from 'react';
import { GEARS, type GearId, type GearSpec } from '../../shared/types';
import { GearShifter } from './components/GearShifter';
import { StatusBar } from './components/StatusBar';
import { Tachometer } from './components/Tachometer';
import { TerminalPane } from './components/TerminalPane';
import { ThemeSwitch } from './components/ThemeSwitch';
import { useUsage } from './hooks/useUsage';
import { gearshift } from './lib/gearshift';
import { useTheme } from './theme/ThemeProvider';

export default function App() {
  const { theme } = useTheme();
  const usage = useUsage();
  const [gearId, setGearId] = useState<GearId | null>(null);

  const gearSpec = useMemo<GearSpec | null>(
    () => (gearId === null ? null : GEARS.find((g) => g.gear === gearId) ?? null),
    [gearId],
  );

  const handleEngage = useCallback((id: GearId | null) => {
    setGearId(id);
    if (id !== null) {
      const spec = GEARS.find((g) => g.gear === id);
      if (spec !== undefined) gearshift.setModel(spec.modelArg);
    }
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <div className="wordmark">
            GEARSHIFT
            {theme.wordmarkCjk !== undefined && (
              <span className="wordmark-cjk">{theme.wordmarkCjk}</span>
            )}
          </div>
          <div className="tagline">MANUAL TRANSMISSION FOR CLAUDE CODE</div>
        </div>
        <div className="header-controls">
          <ThemeSwitch />
          <StatusBar gear={gearSpec} usage={usage} />
        </div>
      </header>

      <main className="app-main">
        <section className="cluster-pane" aria-label="Instrument cluster">
          <Tachometer
            usage={usage}
            modelLabel={gearSpec !== null ? gearSpec.label : 'Neutral'}
          />
        </section>
        <section className="console-pane" aria-label="Gear selector">
          <GearShifter engaged={gearId} onEngage={handleEngage} />
        </section>
      </main>

      <section className="infotainment" aria-label="Terminal">
        <TerminalPane />
      </section>
    </div>
  );
}
