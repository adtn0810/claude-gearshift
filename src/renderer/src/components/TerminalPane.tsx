import { useEffect, useRef } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { gearshift, isBridged } from '../lib/gearshift';
import { useTheme } from '../theme/ThemeProvider';

/**
 * The infotainment screen: an xterm.js terminal wired to the Claude Code PTY,
 * framed in a dark bezel with a power LED and etched labelling.
 */
export function TerminalPane() {
  const { theme } = useTheme();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const termRef = useRef<Terminal | null>(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  // Mount the terminal exactly once; theme updates are applied separately.
  useEffect(() => {
    const host = hostRef.current;
    if (host === null) return;

    const term = new Terminal({
      fontFamily: themeRef.current.fonts.mono,
      fontSize: 13,
      lineHeight: 1.25,
      letterSpacing: 0,
      cursorBlink: true,
      cursorStyle: 'block',
      scrollback: 8000,
      theme: { ...themeRef.current.xterm },
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(host);
    termRef.current = term;

    const syncSize = (): void => {
      try {
        fit.fit();
        gearshift.ptyResize(term.cols, term.rows);
      } catch {
        // host not laid out yet — the observer will fire again
      }
    };
    syncSize();

    const offData = gearshift.onPtyData((chunk) => term.write(chunk));
    const offExit = gearshift.onPtyExit((code) => {
      term.write(`\r\n\x1b[2m\x1b[3m— session ended (exit ${code}) —\x1b[0m\r\n`);
    });
    const dataSub = term.onData((data) => gearshift.ptyWrite(data));

    if (!isBridged) {
      term.write('\x1b[1mGEARSHIFT\x1b[0m \x1b[2m· cockpit preview\x1b[0m\r\n');
      term.write('\x1b[2mNo PTY bridge detected — running outside Electron.\x1b[0m\r\n');
    }

    const observer = new ResizeObserver(syncSize);
    observer.observe(host);

    return () => {
      observer.disconnect();
      offData();
      offExit();
      dataSub.dispose();
      term.dispose();
      termRef.current = null;
    };
  }, []);

  // Re-skin the live terminal whenever the theme changes.
  useEffect(() => {
    const term = termRef.current;
    if (term === null) return;
    term.options.theme = { ...theme.xterm };
    term.options.fontFamily = theme.fonts.mono;
  }, [theme]);

  return (
    <div className="terminal-bezel">
      <div className="bezel-head">
        <span className="power-led" aria-hidden="true" />
        <span className="bezel-label">CLAUDE CODE</span>
        <span className="bezel-sub">PCM · TERMINAL</span>
      </div>
      <div
        className="terminal-host"
        ref={hostRef}
        style={{ backgroundColor: theme.xterm.background }}
      />
    </div>
  );
}
