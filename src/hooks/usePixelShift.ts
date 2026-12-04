import { useEffect, useState } from 'react';

const MAX_SHIFT_PX = 10;
const SHIFT_INTERVAL_MS = 2 * 60 * 1000;

export type PixelShift = {
  x: number;
  y: number;
};

const randomOffset = (): number => Math.round((Math.random() * 2 - 1) * MAX_SHIFT_PX);

/** Moves the layout by a small random offset now and then, so static pixels don't burn in. */
export const usePixelShift = (): PixelShift => {
  const [shift, setShift] = useState<PixelShift>({ x: 0, y: 0 });

  useEffect(() => {
    const interval = setInterval(() => {
      setShift({ x: randomOffset(), y: randomOffset() });
    }, SHIFT_INTERVAL_MS);

    return () => clearInterval(interval);
  }, []);

  return shift;
};
