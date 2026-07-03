import type { GearSpec, UsageStats } from '../../../shared/types';

export interface StatusBarProps {
  gear: GearSpec | null;
  usage: UsageStats | null;
}

/** Compact cockpit status: engaged gear, active model, context load. */
export function StatusBar({ gear, usage }: StatusBarProps) {
  const ctxHot = usage !== null && usage.contextPct >= 80;
  return (
    <div className="statusbar">
      <div className="status-cell">
        <span className="status-label">GEAR</span>
        <span className="status-value status-gear">{gear !== null ? gear.gear : 'N'}</span>
      </div>
      <div className="status-sep" />
      <div className="status-cell">
        <span className="status-label">MODEL</span>
        <span className="status-value">
          {gear !== null ? gear.label.toUpperCase() : 'NEUTRAL'}
        </span>
      </div>
      <div className="status-sep" />
      <div className="status-cell">
        <span className="status-label">CTX</span>
        <span className={`status-value${ctxHot ? ' danger' : ''}`}>
          {usage !== null ? `${Math.round(usage.contextPct)}%` : '—'}
        </span>
      </div>
    </div>
  );
}
