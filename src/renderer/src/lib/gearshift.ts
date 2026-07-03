/**
 * Safe access to the preload bridge. When the renderer runs outside Electron
 * (plain-browser dev) `window.gearshift` is undefined, so every call falls
 * back to a no-op stub and the UI still renders.
 */
type GearshiftApi = Window['gearshift'];

const stub: GearshiftApi = {
  ptyWrite: () => undefined,
  ptyResize: () => undefined,
  setModel: () => undefined,
  getUsage: () => Promise.resolve(null),
  onPtyData: () => () => undefined,
  onPtyExit: () => () => undefined,
  onUsage: () => () => undefined,
};

export const isBridged: boolean =
  typeof window !== 'undefined' && typeof window.gearshift === 'object' && window.gearshift !== null;

export const gearshift: GearshiftApi = isBridged ? window.gearshift : stub;
