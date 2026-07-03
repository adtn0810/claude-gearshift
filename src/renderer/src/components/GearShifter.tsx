import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { GEARS, type GearId, type GearSpec } from '../../../shared/types';
import { playClunk } from '../lib/audio';

// ── Gate geometry (px, plate-local; origin at gate center) ───────────────
const CHANNEL_XS = [-92, 0, 92] as const;
const TRAVEL = 96; // vertical throw from neutral bar to a gear seat
const SLOT_W = 26; // slot bore width
const KNOB_SIZE = 72;
const PLATE_W = 320;
const PLATE_H = 384;
const CENTER_X = PLATE_W / 2;
const CENTER_Y = PLATE_H / 2;
const SNAP_RATIO = 0.6; // beyond 60% of travel → snap into gear
const CHANNEL_CAPTURE = 22; // px of lateral slack that still counts as "in channel"

const GEAR_POS: Record<GearId, { x: number; y: number }> = {
  '1': { x: -92, y: -TRAVEL },
  '2': { x: -92, y: TRAVEL },
  '3': { x: 0, y: -TRAVEL },
  '4': { x: 0, y: TRAVEL },
  '5': { x: 92, y: -TRAVEL },
  R: { x: 92, y: TRAVEL },
};

const GEAR_IDS = Object.keys(GEAR_POS) as GearId[];

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

function nearestChannel(x: number): number {
  let best: number = CHANNEL_XS[0];
  for (const c of CHANNEL_XS) {
    if (Math.abs(c - x) < Math.abs(best - x)) best = c;
  }
  return best;
}

function gearAt(channelX: number, ySign: number): GearId | null {
  for (const id of GEAR_IDS) {
    const p = GEAR_POS[id];
    if (p.x === channelX && Math.sign(p.y) === ySign) return id;
  }
  return null;
}

function specOf(id: GearId): GearSpec | undefined {
  return GEARS.find((g) => g.gear === id);
}

function shortModelName(modelArg: string): string {
  switch (modelArg) {
    case 'haiku':
      return 'HAIKU';
    case 'sonnet[1m]':
      return 'SONNET 1M';
    case 'opus':
      return 'OPUS';
    case 'fable':
      return 'FABLE';
    case 'default':
      return 'DEFAULT';
    default:
      return modelArg.toUpperCase();
  }
}

/**
 * Constrains a raw drag point to the H-gate: vertical motion only inside a
 * channel, lateral motion only along the neutral bar. A knob seated deep in
 * a channel is locked to it until it returns near neutral.
 */
function constrainToGate(
  rawX: number,
  rawY: number,
  prev: { x: number; y: number },
): { x: number; y: number } {
  if (Math.abs(prev.y) > 10) {
    // Deep in a channel: only vertical travel until back at the bar.
    return { x: nearestChannel(prev.x), y: clamp(rawY, -TRAVEL, TRAVEL) };
  }
  const ch = nearestChannel(rawX);
  if (Math.abs(rawX - ch) <= CHANNEL_CAPTURE && Math.abs(rawY) > 8) {
    // Aligned with a channel mouth: enter it.
    return { x: ch, y: clamp(rawY, -TRAVEL, TRAVEL) };
  }
  // On the neutral bar.
  return { x: clamp(rawX, -92, 92), y: 0 };
}

const SETTLE_TRANSITION = 'transform 240ms cubic-bezier(0.2, 1.6, 0.3, 1)';
const GLIDE_TRANSITION = 'transform 110ms cubic-bezier(0.4, 0, 0.6, 1)';

interface DragState {
  active: boolean;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
}

export interface GearShifterProps {
  engaged: GearId | null;
  onEngage: (gear: GearId | null) => void;
}

export function GearShifter({ engaged, onEngage }: GearShifterProps) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [transition, setTransition] = useState(SETTLE_TRANSITION);
  const [shaking, setShaking] = useState(false);

  const posRef = useRef(pos);
  const engagedRef = useRef<GearId | null>(engaged);
  const dragRef = useRef<DragState>({
    active: false,
    pointerId: -1,
    startClientX: 0,
    startClientY: 0,
    originX: 0,
    originY: 0,
  });
  const timersRef = useRef<number[]>([]);

  engagedRef.current = engaged;

  const movePos = useCallback((next: { x: number; y: number }) => {
    posRef.current = next;
    setPos(next);
  }, []);

  const clearTimers = useCallback(() => {
    for (const t of timersRef.current) window.clearTimeout(t);
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const engage = useCallback(
    (gear: GearId | null) => {
      if (gear === engagedRef.current) return;
      onEngage(gear);
      if (gear !== null) {
        playClunk();
        setShaking(true);
        timersRef.current.push(
          window.setTimeout(() => setShaking(false), 180),
        );
      }
    },
    [onEngage],
  );

  /** Animate the knob through a legal H-path to a series of waypoints. */
  const runPath = useCallback(
    (waypoints: { x: number; y: number }[], onArrive: () => void) => {
      clearTimers();
      let delay = 0;
      waypoints.forEach((wp, i) => {
        const last = i === waypoints.length - 1;
        timersRef.current.push(
          window.setTimeout(() => {
            setTransition(last ? SETTLE_TRANSITION : GLIDE_TRANSITION);
            movePos(wp);
            if (last) {
              timersRef.current.push(window.setTimeout(onArrive, 190));
            }
          }, delay),
        );
        delay += last ? 0 : 115;
      });
    },
    [clearTimers, movePos],
  );

  /** Shift to a gear (or neutral) via the legal path through the bar. */
  const shiftTo = useCallback(
    (gear: GearId | null) => {
      const from = posRef.current;
      const target = gear === null ? { x: 0, y: 0 } : GEAR_POS[gear];
      const waypoints: { x: number; y: number }[] = [];
      if (Math.abs(from.y) > 1 && from.x !== target.x) {
        waypoints.push({ x: nearestChannel(from.x), y: 0 });
      }
      if (from.x !== target.x && target.y !== 0) {
        waypoints.push({ x: target.x, y: 0 });
      }
      waypoints.push(target);
      runPath(waypoints, () => engage(gear));
    },
    [engage, runPath],
  );

  // ── Pointer drag ────────────────────────────────────────────────────────
  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      clearTimers();
      dragRef.current = {
        active: true,
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        originX: posRef.current.x,
        originY: posRef.current.y,
      };
      setDragging(true);
    },
    [clearTimers],
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const d = dragRef.current;
      if (!d.active || e.pointerId !== d.pointerId) return;
      const rawX = d.originX + (e.clientX - d.startClientX);
      const rawY = d.originY + (e.clientY - d.startClientY);
      movePos(constrainToGate(rawX, rawY, posRef.current));
    },
    [movePos],
  );

  const finishDrag = useCallback(() => {
    const d = dragRef.current;
    if (!d.active) return;
    d.active = false;
    setDragging(false);
    const p = posRef.current;
    if (Math.abs(p.y) >= TRAVEL * SNAP_RATIO) {
      const ch = nearestChannel(p.x);
      const gear = gearAt(ch, Math.sign(p.y));
      setTransition(SETTLE_TRANSITION);
      movePos({ x: ch, y: Math.sign(p.y) * TRAVEL });
      timersRef.current.push(window.setTimeout(() => engage(gear), 150));
    } else {
      // Not far enough into a channel → spring back to neutral center.
      shiftTo(null);
    }
  }, [engage, movePos, shiftTo]);

  const onPointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.pointerId !== dragRef.current.pointerId) return;
      finishDrag();
    },
    [finishDrag],
  );

  const onKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLDivElement>) => {
      const key = e.key.toUpperCase();
      if (key === 'N') {
        shiftTo(null);
        e.preventDefault();
        return;
      }
      if ((GEAR_IDS as string[]).includes(key)) {
        shiftTo(key as GearId);
        e.preventDefault();
      }
    },
    [shiftTo],
  );

  // ── Render ──────────────────────────────────────────────────────────────
  const engagedPos = engaged !== null ? GEAR_POS[engaged] : null;

  return (
    <div className="shifter-console">
      <div
        className={`gate-plate${shaking ? ' shake' : ''}`}
        style={{ width: PLATE_W, height: PLATE_H }}
      >
        {/* Corner hex screws */}
        <div className="screw tl" />
        <div className="screw tr" />
        <div className="screw bl" />
        <div className="screw br" />

        {/* H-pattern slots */}
        {CHANNEL_XS.map((cx) => (
          <div
            key={`ch${cx}`}
            className="gate-slot"
            style={{
              left: CENTER_X + cx - SLOT_W / 2,
              top: CENTER_Y - TRAVEL - SLOT_W / 2,
              width: SLOT_W,
              height: TRAVEL * 2 + SLOT_W,
            }}
          />
        ))}
        <div
          className="gate-slot"
          style={{
            left: CENTER_X - 92 - SLOT_W / 2,
            top: CENTER_Y - SLOT_W / 2,
            width: 92 * 2 + SLOT_W,
            height: SLOT_W,
          }}
        />

        {/* Engraved gear labels */}
        {GEAR_IDS.map((id) => {
          const p = GEAR_POS[id];
          const spec = specOf(id);
          const top = p.y < 0;
          return (
            <div
              key={`lbl${id}`}
              className={`gear-label ${top ? 'top' : 'bottom'}${engaged === id ? ' active' : ''}`}
              style={{
                left: CENTER_X + p.x,
                top: CENTER_Y + p.y + (top ? -(SLOT_W / 2 + 7) : SLOT_W / 2 + 7),
              }}
            >
              <span className="gear-num">{id}</span>
              <span className="gear-model">{spec !== undefined ? shortModelName(spec.modelArg) : ''}</span>
            </div>
          );
        })}

        {/* Edge-lit latch ring on the engaged slot */}
        {engagedPos !== null && (
          <div
            className="slot-latch"
            style={{ left: CENTER_X + engagedPos.x, top: CENTER_Y + engagedPos.y }}
          />
        )}

        {/* Click-to-shift targets (gears + neutral) */}
        {GEAR_IDS.map((id) => {
          const p = GEAR_POS[id];
          return (
            <button
              key={`tgt${id}`}
              type="button"
              className="gear-target"
              aria-label={`Shift to gear ${id}`}
              style={{ left: CENTER_X + p.x - 30, top: CENTER_Y + p.y - 32 }}
              onClick={() => shiftTo(id)}
            />
          );
        })}
        <button
          type="button"
          className="gear-target neutral"
          aria-label="Shift to neutral"
          style={{ left: CENTER_X - 30, top: CENTER_Y - 32 }}
          onClick={() => shiftTo(null)}
        />

        {/* The knob */}
        <div
          className={`knob${dragging ? ' dragging' : ''}`}
          role="slider"
          aria-label="Gear shifter knob"
          aria-valuetext={engaged === null ? 'Neutral' : `Gear ${engaged}`}
          tabIndex={0}
          style={{
            left: CENTER_X - KNOB_SIZE / 2,
            top: CENTER_Y - KNOB_SIZE / 2,
            width: KNOB_SIZE,
            height: KNOB_SIZE,
            transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
            transition: dragging ? 'none' : transition,
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
        >
          <svg className="knob-noise" width={KNOB_SIZE} height={KNOB_SIZE} aria-hidden="true">
            <defs>
              <filter id="gsKnobGrain">
                <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
                <feColorMatrix
                  type="matrix"
                  values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.05 0"
                />
              </filter>
            </defs>
            <circle cx={KNOB_SIZE / 2} cy={KNOB_SIZE / 2} r={KNOB_SIZE / 2} filter="url(#gsKnobGrain)" />
          </svg>
          <svg className="knob-stitch" width={KNOB_SIZE} height={KNOB_SIZE} aria-hidden="true">
            <circle
              cx={KNOB_SIZE / 2}
              cy={KNOB_SIZE / 2}
              r={31}
              fill="none"
              stroke="var(--gs-knob-stitch)"
              strokeWidth={1.4}
              strokeDasharray="4 3"
              opacity={0.9}
            />
          </svg>
          <div className="knob-cap">
            <svg viewBox="-20 -20 40 40" width={34} height={34} aria-hidden="true">
              <g
                stroke="rgba(255,255,255,0.45)"
                strokeWidth={2.2}
                strokeLinecap="round"
                fill="none"
              >
                <line x1={-12} y1={-11} x2={-12} y2={11} />
                <line x1={0} y1={-11} x2={0} y2={11} />
                <line x1={12} y1={-11} x2={12} y2={11} />
                <line x1={-12} y1={0} x2={12} y2={0} />
              </g>
              {GEAR_IDS.map((id) => {
                const p = GEAR_POS[id];
                const active = engaged === id;
                return (
                  <circle
                    key={`dot${id}`}
                    cx={(p.x / 92) * 12}
                    cy={(p.y / TRAVEL) * 11}
                    r={active ? 3.2 : 2.2}
                    className={active ? 'knob-dot active' : 'knob-dot'}
                  />
                );
              })}
              <circle
                cx={0}
                cy={0}
                r={engaged === null ? 3.2 : 2.2}
                className={engaged === null ? 'knob-dot active' : 'knob-dot'}
              />
            </svg>
          </div>
        </div>
      </div>
      <div className="shifter-plaque">GEARSHIFT · 5+R DOG-LEG BOX</div>
    </div>
  );
}
