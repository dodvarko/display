import { useEffect, useState } from 'react';
import { NowPlaying as NowPlayingData } from '../../types/media.ts';
import { formatDuration, playbackPosition } from '../../utils/media.ts';
import Artwork from './Artwork.tsx';

const TICK_MS = 1000;

/** Re-renders every second, so only the card ticks and not the whole page. */
const useNow = (): number => {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(interval);
  }, []);

  return now;
};

type ProgressProps = {
  position: number;
  duration?: number;
};

const ProgressBar = ({ position, duration }: ProgressProps) => (
  <div className="h-1.5 mx-[60px] flex-none rounded-full bg-neutral-800 overflow-hidden">
    {
      duration !== undefined &&
      <div className="h-full bg-white" style={ { width: `${ (position / duration) * 100 }%` } }/>
    }
  </div>
);

const RemainingTime = ({ position, duration }: ProgressProps) => {
  if (duration === undefined) {
    return null;
  }

  return (
    <div className="flex-none text-right tabular-nums">
      <div className="text-7xl">−{ formatDuration(duration - position) }</div>
      <div className="text-4xl text-neutral-500">{ formatDuration(duration) }</div>
    </div>
  );
};

type NowPlayingProps = {
  nowPlaying: NowPlayingData;
};

const NowPlaying = ({ nowPlaying }: NowPlayingProps) => {
  const now = useNow();
  const position = playbackPosition(nowPlaying, now);

  return (
    <>
      <ProgressBar position={ position } duration={ nowPlaying.duration }/>
      <div className="flex-1 min-h-0 flex items-center gap-10 px-[60px] pt-5 pb-7">
        <Artwork kind={ nowPlaying.kind } url={ nowPlaying.pictureUrl }/>
        <div className="flex-1 min-w-0 flex flex-col gap-2.5">
          <div className="text-6xl font-semibold truncate leading-tight">{ nowPlaying.title }</div>
          {
            nowPlaying.subtitle !== '' &&
            <div className="text-[44px] text-neutral-400 truncate leading-tight">{ nowPlaying.subtitle }</div>
          }
        </div>
        <RemainingTime position={ position } duration={ nowPlaying.duration }/>
      </div>
    </>
  );
};

export default NowPlaying;
