import { useEffect, useState } from 'react';
import type { UsageStats } from '../../../shared/types';
import { gearshift } from '../lib/gearshift';

/**
 * Live usage stats: seeds from getUsage() then follows onUsage pushes.
 * Returns null until the first reading arrives (plain-browser dev stays null).
 */
export function useUsage(): UsageStats | null {
  const [usage, setUsage] = useState<UsageStats | null>(null);

  useEffect(() => {
    let alive = true;
    gearshift
      .getUsage()
      .then((stats) => {
        if (alive && stats !== null) setUsage(stats);
      })
      .catch(() => undefined);
    const unsubscribe = gearshift.onUsage((stats) => {
      if (alive) setUsage(stats);
    });
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);

  return usage;
}
