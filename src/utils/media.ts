import { HassEntity } from 'home-assistant-js-websocket';
import { EntityData } from '../types/sensors.ts';
import { MediaKind, NowPlaying } from '../types/media.ts';

const SUBTITLE_SEPARATOR = ' · ';
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 60 * SECONDS_PER_MINUTE;
const MS_PER_SECOND = 1000;

type Attributes = HassEntity['attributes'];

// Attributes come from HA unvalidated, so each one is narrowed before use.
const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value : undefined;

const finiteNumber = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;

/** HA types season and episode as strings, though most integrations send numbers. */
const numberOrNumericText = (value: unknown): number | undefined =>
  finiteNumber(value) ?? (text(value) === undefined ? undefined : finiteNumber(Number(value)));

const joinParts = (parts: Array<string | undefined>, separator: string): string =>
  parts.filter((part): part is string => part !== undefined).join(separator);

const TV_CONTENT_TYPES = ['tvshow', 'episode'];
const MOVIE_CONTENT_TYPES = ['movie', 'video'];

const mediaKind = (attributes: Attributes): MediaKind => {
  // Some integrations report episodes as `episode` or `video`; a series title gives them away.
  if (TV_CONTENT_TYPES.includes(attributes.media_content_type) || text(attributes.media_series_title)) {
    return 'tvshow';
  }
  return MOVIE_CONTENT_TYPES.includes(attributes.media_content_type) ? 'movie' : 'music';
};

const prefixed = (prefix: string, value: number | undefined): string | undefined =>
  value === undefined ? undefined : `${ prefix }${ value }`;

type Texts = { title?: string; subtitle: string };

const TEXTS: Record<MediaKind, (attributes: Attributes) => Texts> = {
  music: (attributes) => ({
    title: text(attributes.media_title),
    subtitle: joinParts([text(attributes.media_artist), text(attributes.media_album_name)], SUBTITLE_SEPARATOR),
  }),
  tvshow: (attributes) => {
    const series = text(attributes.media_series_title);
    const episodeName = text(attributes.media_title);
    const episodeNumber = joinParts([
      prefixed('S', numberOrNumericText(attributes.media_season)),
      prefixed('E', numberOrNumericText(attributes.media_episode)),
    ], ' ');
    return {
      title: series ?? episodeName,
      // Without a series title the episode name is already the title.
      subtitle: joinParts([text(episodeNumber), series ? episodeName : undefined], SUBTITLE_SEPARATOR),
    };
  },
  movie: (attributes) => ({ title: text(attributes.media_title), subtitle: '' }),
};

const pictureUrl = (picture: string | undefined, haUrl: string | undefined): string | undefined => {
  if (picture === undefined || /^https?:\/\//.test(picture)) {
    return picture;
  }
  return haUrl === undefined ? undefined : `${ haUrl.replace(/\/$/, '') }${ picture }`;
};

const toNowPlaying = (entity: HassEntity, haUrl: string | undefined): NowPlaying | undefined => {
  const { attributes } = entity;
  const kind = mediaKind(attributes);
  const { title, subtitle } = TEXTS[kind](attributes);
  if (title === undefined) {
    return undefined;
  }

  const duration = finiteNumber(attributes.media_duration);
  const position = finiteNumber(attributes.media_position);
  const reportedAt = Date.parse(text(attributes.media_position_updated_at) ?? '');
  return {
    entityId: entity.entity_id,
    kind,
    title,
    subtitle,
    pictureUrl: pictureUrl(text(attributes.entity_picture), haUrl),
    // Without a position the progress is unknown, so the card shows no bar and no times.
    duration: duration !== undefined && duration > 0 && position !== undefined ? duration : undefined,
    position: Math.max(0, position ?? 0),
    positionUpdatedAt: Number.isFinite(reportedAt) ? reportedAt : Date.parse(entity.last_updated),
  };
};

/**
 * The first of `entityIds` (in priority order) that is playing something with a title.
 * Paused players count as not playing: HomePods sit paused for hours.
 * Short gaps between tracks are bridged by the card's hold in `useNowPlaying`.
 */
export const selectNowPlaying = (data: EntityData, entityIds: string[], haUrl: string | undefined): NowPlaying | undefined =>
  entityIds
    .map((entityId) => data.find(([id]) => id === entityId)?.[1])
    .filter((entity): entity is HassEntity => entity?.state === 'playing')
    .map((entity) => toNowPlaying(entity, haUrl))
    .find((nowPlaying): nowPlaying is NowPlaying => nowPlaying !== undefined);

/** Current position in seconds, extrapolated from the last report and kept within the duration. */
export const playbackPosition = (nowPlaying: NowPlaying, now: number): number => {
  const elapsed = Math.max(0, (now - nowPlaying.positionUpdatedAt) / MS_PER_SECOND);
  const position = nowPlaying.position + elapsed;
  return nowPlaying.duration === undefined ? position : Math.min(nowPlaying.duration, position);
};

const pad = (value: number): string => String(value).padStart(2, '0');

/** `m:ss` below an hour, `h:mm:ss` from an hour on. */
export const formatDuration = (seconds: number): string => {
  const whole = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(whole / SECONDS_PER_HOUR);
  const minutes = Math.floor((whole % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const rest = pad(whole % SECONDS_PER_MINUTE);
  return hours > 0 ? `${ hours }:${ pad(minutes) }:${ rest }` : `${ minutes }:${ rest }`;
};
