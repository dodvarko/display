import { useState } from 'react';
import { PiFilmStripDuotone, PiSpeakerHifiDuotone, PiTelevisionDuotone } from 'react-icons/pi';
import { MediaKind } from '../../types/media.ts';

const SHAPES: Record<MediaKind, string> = {
  music: 'aspect-square',
  tvshow: 'aspect-video',
  movie: 'aspect-[2/3]',
};

const PLACEHOLDER_ICONS: Record<MediaKind, typeof PiSpeakerHifiDuotone> = {
  music: PiSpeakerHifiDuotone,
  tvshow: PiTelevisionDuotone,
  movie: PiFilmStripDuotone,
};

type ArtworkProps = {
  kind: MediaKind;
  url?: string;
};

/**
 * Cover, episode still or poster in the shape of its kind. Falls back to an icon of the same shape
 * when there is no picture or it fails to load. Only the URL that failed shows the placeholder, so the
 * next URL (HA rotates the proxy token every few minutes) gets a fresh attempt without remounting.
 */
const Artwork = ({ kind, url }: ArtworkProps) => {
  const [failedUrl, setFailedUrl] = useState<string>();
  const frame = `h-full flex-none rounded-2xl ${ SHAPES[kind] }`;

  if (url === undefined || url === failedUrl) {
    const Icon = PLACEHOLDER_ICONS[kind];
    return (
      <div className={ `${ frame } flex items-center justify-center bg-neutral-900 text-neutral-500` }>
        <Icon className="text-8xl"/>
      </div>
    );
  }

  return <img className={ `${ frame } object-cover` } src={ url } alt="" onError={ () => setFailedUrl(url) }/>;
};

export default Artwork;
