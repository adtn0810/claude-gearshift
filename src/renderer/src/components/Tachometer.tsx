import { useMemo } from 'react';
import type { UsageStats } from '../../../shared/types';
import { useSpring } from '../hooks/useSpring';
import { formatTokens } from '../lib/format';

const C = 220; // dial center in the 440x440 viewBox
const START_DEG = 135; // value 0 → lower-left
const DEG_PER_UNIT = 27; // 270° sweep across 0..10
const REDLINE_FROM = 8;

const toRad = (deg: number): number => (deg * Math.PI) / 180;
const angleOf = (v: number): number => START_DEG + v * DEG_PER_UNIT;
const polar = (r: number, deg: number): { x: number; y: number } => ({
  x: C + r * Math.cos(toRad(deg)),
  y: C + r * Math.sin(toRad(deg)),
});

function arcPath(r: number, fromDeg: number, toDeg: number): string {
  const a = polar(r, fromDeg);
  const b = polar(r, toDeg);
  const large = toDeg - fromDeg > 180 ? 1 : 0;
  return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
}

interface TickLine {
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  major: boolean;
  red: boolean;
}

function buildTicks(): TickLine[] {
  const ticks: TickLine[] = [];
  for (let q = 0; q <= 40; q++) {
    const v = q / 4;
    const major = q % 4 === 0;
    const deg = angleOf(v);
    const outer = polar(188, deg);
    const inner = polar(major ? 166 : 178, deg);
    ticks.push({
      key: `t${q}`,
      x1: outer.x,
      y1: outer.y,
      x2: inner.x,
      y2: inner.y,
      major,
      red: v >= REDLINE_FROM,
    });
  }
  return ticks;
}

const NUMERAL_RADIUS = 143;
const BRUSH_RINGS = [68, 82, 96, 110, 124, 138, 152, 164, 176, 190];

export interface TachometerProps {
  usage: UsageStats | null;
  modelLabel: string;
}

export function Tachometer({ usage, modelLabel }: TachometerProps) {
  const pct = usage === null ? 0 : Math.min(100, Math.max(0, usage.contextPct));
  const springValue = useSpring(pct / 10, { stiffness: 120, damping: 14, mass: 1 });
  const needleDeg = angleOf(Math.min(10.35, Math.max(-0.35, springValue)));
  const danger = pct >= 80;

  const ticks = useMemo(buildTicks, []);
  const numerals = useMemo(
    () =>
      Array.from({ length: 11 }, (_, i) => {
        const p = polar(NUMERAL_RADIUS, angleOf(i));
        return { key: `n${i}`, value: i, x: p.x, y: p.y, red: i >= REDLINE_FROM };
      }),
    [],
  );

  const pctText = usage === null ? '--' : String(Math.round(pct));
  const tokensText =
    usage === null
      ? '--- / --- TKN'
      : `${formatTokens(usage.contextTokens)} / ${formatTokens(usage.contextLimit)} TKN`;

  return (
    <div className="tach-wrap">
      <svg
        className="tach"
        viewBox="0 0 440 440"
        role="img"
        aria-label={`Context usage ${pctText} percent`}
      >
        <defs>
          <linearGradient id="gsBezelSheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="0.28" stopColor="#ffffff" stopOpacity="0.08" />
            <stop offset="0.55" stopColor="#000000" stopOpacity="0.55" />
            <stop offset="0.78" stopColor="#ffffff" stopOpacity="0.18" />
            <stop offset="1" stopColor="#000000" stopOpacity="0.6" />
          </linearGradient>
          <radialGradient id="gsVignette" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#000000" stopOpacity="0" />
            <stop offset="0.55" stopColor="#000000" stopOpacity="0.05" />
            <stop offset="0.82" stopColor="#000000" stopOpacity="0.38" />
            <stop offset="1" stopColor="#000000" stopOpacity="0.72" />
          </radialGradient>
          <radialGradient id="gsFaceGlow" cx="0.5" cy="0.42" r="0.6">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.055" />
            <stop offset="0.45" stopColor="#ffffff" stopOpacity="0.015" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="gsHub" cx="0.38" cy="0.32" r="0.9">
            <stop offset="0" stopColor="#7c828b" />
            <stop offset="0.45" stopColor="#3a3e45" />
            <stop offset="1" stopColor="#131418" />
          </radialGradient>
          <pattern id="gsScan" width="4" height="3" patternUnits="userSpaceOnUse">
            <rect width="4" height="3" fill="none" />
            <rect y="2" width="4" height="1" fill="rgba(0,0,0,0.30)" />
          </pattern>
          <filter id="gsNeedleGlow" x="-60%" y="-60%" width="220%" height="220%">
            <feDropShadow
              dx="0"
              dy="0"
              stdDeviation="5"
              style={{ floodColor: 'var(--gs-danger)', floodOpacity: 0.85 }}
            />
          </filter>
        </defs>

        {/* Bezel: base metal ring + gradient sheen for the machined look */}
        <circle cx={C} cy={C} r={211} fill="none" stroke="var(--gs-bezel)" strokeWidth={9} />
        <circle
          cx={C}
          cy={C}
          r={211}
          fill="none"
          stroke="url(#gsBezelSheen)"
          strokeWidth={9}
          opacity={0.75}
        />
        <circle cx={C} cy={C} r={205.5} fill="none" stroke="#000000" strokeOpacity={0.8} strokeWidth={2} />

        {/* Dial face: theme base, vignette to black edge, soft top glow */}
        <circle cx={C} cy={C} r={204} fill="var(--gs-gauge-face)" />
        <circle cx={C} cy={C} r={204} fill="url(#gsVignette)" />
        <circle cx={C} cy={C} r={204} fill="url(#gsFaceGlow)" />

        {/* Circular brushed texture */}
        <g fill="none" stroke="var(--gs-gauge-tick)" opacity={0.05}>
          {BRUSH_RINGS.map((r, i) => (
            <circle key={r} cx={C} cy={C} r={r} strokeWidth={i % 2 === 0 ? 0.5 : 0.9} />
          ))}
        </g>

        {/* Redline band 8 → 10 */}
        <path
          d={arcPath(193, angleOf(REDLINE_FROM), angleOf(10))}
          fill="none"
          stroke="var(--gs-redline)"
          strokeWidth={9}
          opacity={0.92}
        />

        {/* Ticks */}
        <g strokeLinecap="round">
          {ticks.map((t) => (
            <line
              key={t.key}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.red ? 'var(--gs-redline)' : 'var(--gs-gauge-tick)'}
              strokeWidth={t.major ? 3.4 : 1.3}
              opacity={t.major ? 1 : 0.65}
            />
          ))}
        </g>

        {/* Numerals */}
        <g className="tach-numerals" textAnchor="middle">
          {numerals.map((n) => (
            <text
              key={n.key}
              x={n.x}
              y={n.y}
              dy="0.36em"
              className={`tach-numeral${n.red ? ' red' : ''}`}
            >
              {n.value}
            </text>
          ))}
        </g>

        {/* LIMIT tell-tale */}
        <g className={`tach-telltale${danger ? ' active' : ''}`}>
          <rect x={192} y={140} width={56} height={20} rx={4} />
          <text x={C} y={150} dy="0.36em" textAnchor="middle">
            LIMIT
          </text>
        </g>

        {/* LCD readout */}
        <g className="tach-lcd">
          <rect
            x={146}
            y={254}
            width={148}
            height={90}
            rx={8}
            fill="var(--gs-lcd-bg)"
            stroke="rgba(255,255,255,0.07)"
            strokeWidth={1}
          />
          <text x={C} y={290} textAnchor="middle" className="lcd-line-pct">
            <tspan className="lcd-pct">{pctText}</tspan>
            <tspan className="lcd-pct-unit" dx={5}>
              % CTX
            </tspan>
          </text>
          <text x={C} y={315} textAnchor="middle" className="lcd-tokens">
            {tokensText}
          </text>
          <text x={C} y={333} textAnchor="middle" className="lcd-model">
            {modelLabel.toUpperCase()}
          </text>
          <rect x={146} y={254} width={148} height={90} rx={8} fill="url(#gsScan)" pointerEvents="none" />
        </g>

        {/* Needle */}
        <g
          transform={`translate(${C} ${C}) rotate(${needleDeg})`}
          filter={danger ? 'url(#gsNeedleGlow)' : undefined}
        >
          <path d="M -52 -8 L -20 -8 L -20 8 L -52 8 Z" fill="#101114" stroke="#000" strokeOpacity={0.6} />
          <polygon
            points="-50,-6.5 146,-2.2 157,0 146,2.2 -50,6.5"
            fill="var(--gs-needle)"
            stroke="rgba(0,0,0,0.35)"
            strokeWidth={0.5}
          />
        </g>

        {/* Hub + cap over the needle root */}
        <circle cx={C} cy={C} r={27} fill="url(#gsHub)" stroke="#000000" strokeOpacity={0.65} strokeWidth={1.5} />
        <circle cx={C} cy={C} r={17} fill="#0c0d10" stroke="var(--gs-bezel)" strokeOpacity={0.5} strokeWidth={0.8} />
        <text x={C} y={C} dy="0.36em" textAnchor="middle" className="tach-hub-text">
          GEARSHIFT
        </text>
      </svg>

      {/* Sub-dial text tiles flanking the dial cutout corners */}
      <div className="tach-minis">
        <div className="mini-readout">
          <span className="mini-label">SESSION IN</span>
          <span className="mini-value">
            {usage === null ? '---' : formatTokens(usage.sessionInputTokens)}
          </span>
          <span className="mini-unit">TKN</span>
        </div>
        <div className="mini-readout">
          <span className="mini-label">SESSION OUT</span>
          <span className="mini-value">
            {usage === null ? '---' : formatTokens(usage.sessionOutputTokens)}
          </span>
          <span className="mini-unit">TKN</span>
        </div>
      </div>
    </div>
  );
}
