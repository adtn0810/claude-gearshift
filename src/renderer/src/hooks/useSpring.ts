import { useEffect, useRef, useState } from 'react';

export interface SpringConfig {
  stiffness?: number;
  damping?: number;
  mass?: number;
  /** Below this value+velocity threshold the spring snaps to rest. */
  restDelta?: number;
}

interface SpringSim {
  value: number;
  velocity: number;
  target: number;
  raf: number;
  last: number;
  running: boolean;
}

/**
 * Damped-spring animated number driven by a requestAnimationFrame loop.
 * Defaults (stiffness 120, damping 14, mass 1) are slightly underdamped, so
 * the value overshoots a touch and settles — like a real tach needle blip.
 */
export function useSpring(target: number, config: SpringConfig = {}): number {
  const { stiffness = 120, damping = 14, mass = 1, restDelta = 0.001 } = config;
  const [value, setValue] = useState(target);
  const sim = useRef<SpringSim>({
    value: target,
    velocity: 0,
    target,
    raf: 0,
    last: 0,
    running: false,
  });

  useEffect(() => {
    const s = sim.current;
    s.target = target;
    if (s.running) return; // the live loop will chase the new target
    s.running = true;
    s.last = performance.now();

    const step = (now: number): void => {
      const dt = Math.min(Math.max((now - s.last) / 1000, 0), 1 / 30);
      s.last = now;
      // Semi-implicit Euler with substeps for numerical stability.
      const substeps = 4;
      const h = dt / substeps;
      for (let i = 0; i < substeps; i++) {
        const accel = (-stiffness * (s.value - s.target) - damping * s.velocity) / mass;
        s.velocity += accel * h;
        s.value += s.velocity * h;
      }
      if (Math.abs(s.velocity) < restDelta && Math.abs(s.value - s.target) < restDelta) {
        s.value = s.target;
        s.velocity = 0;
        s.running = false;
        setValue(s.target);
        return;
      }
      setValue(s.value);
      s.raf = requestAnimationFrame(step);
    };

    s.raf = requestAnimationFrame(step);
  }, [target, stiffness, damping, mass, restDelta]);

  useEffect(() => {
    const s = sim.current;
    return () => {
      cancelAnimationFrame(s.raf);
      s.running = false;
    };
  }, []);

  return value;
}
