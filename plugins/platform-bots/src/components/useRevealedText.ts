import { useEffect, useState } from 'react';

/** Reveals `full` in a few ticks while `active`. Otherwise returns it whole. */
export const useRevealedText = (full: string, active: boolean): string => {
  const [shown, setShown] = useState(active ? '' : full);

  useEffect(() => {
    if (!active) {
      setShown(full);
      return undefined;
    }
    setShown('');
    let index = 0;
    const step = Math.max(2, Math.ceil(full.length / 12));
    const timer = window.setInterval(() => {
      index = Math.min(full.length, index + step);
      setShown(full.slice(0, index));
      if (index >= full.length) window.clearInterval(timer);
    }, 20);
    return () => window.clearInterval(timer);
  }, [active, full]);

  return shown;
};
