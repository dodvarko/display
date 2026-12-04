import { useEffect, useMemo, useState } from 'react';
import { useData } from '../../providers/data.provider.tsx';
import { mediaEntities } from '../../const/media.ts';
import { selectNowPlaying } from '../../utils/media.ts';
import { NowPlaying } from '../../types/media.ts';

/** Players go `idle` for a moment between tracks or episodes; keep the card up meanwhile. */
const STOP_GRACE_MS = 5000;

/** `value` while defined; after it becomes undefined, its last value for `holdMs` more. */
const useHeldValue = <T, >(value: T | undefined, holdMs: number): T | undefined => {
  const [held, setHeld] = useState(value);

  useEffect(() => {
    if (value !== undefined) {
      setHeld(value);
      return undefined;
    }
    const timeout = setTimeout(() => setHeld(undefined), holdMs);
    return () => clearTimeout(timeout);
  }, [value, holdMs]);

  return value ?? held;
};

/** What the highest-priority playing media player is playing, if any. */
export const useNowPlaying = (): NowPlaying | undefined => {
  const { data } = useData();
  const current = useMemo(() => selectNowPlaying(data, mediaEntities, import.meta.env.VITE_HA_URL), [data]);
  return useHeldValue(current, STOP_GRACE_MS);
};
