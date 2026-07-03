/** Compact token-count formatting for instrument readouts: 912, 84.2K, 1.3M. */
export function formatTokens(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0';
  if (n >= 1_000_000) return trimNumber(n / 1_000_000) + 'M';
  if (n >= 1_000) return trimNumber(n / 1_000) + 'K';
  return String(Math.round(n));
}

function trimNumber(v: number): string {
  if (v >= 100) return String(Math.round(v));
  const s = v.toFixed(1);
  return s.endsWith('.0') ? s.slice(0, -2) : s;
}
