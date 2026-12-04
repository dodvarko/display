import { describe, expect, test } from 'vitest';
import { HassEntity } from 'home-assistant-js-websocket';
import { formatDuration, playbackPosition, selectNowPlaying } from './media.ts';
import { EntityData } from '../types/sensors.ts';
import { NowPlaying } from '../types/media.ts';

const HA_URL = 'http://ha.local:8123';
const TV = 'media_player.tv';
const SPEAKER = 'media_player.speaker';
const UPDATED_AT = '2026-12-04T13:50:00.000Z';

const player = (entityId: string, state: string, attributes: Record<string, unknown>): [string, HassEntity] => [
  entityId,
  {
    entity_id: entityId,
    state,
    attributes,
    last_changed: UPDATED_AT,
    last_updated: UPDATED_AT,
    context: { id: '1', parent_id: null, user_id: null },
  },
];

const MUSIC = {
  media_content_type: 'music',
  media_title: 'Song',
  media_artist: 'Artist',
  media_album_name: 'Album',
  media_duration: 166,
  media_position: 10,
  media_position_updated_at: UPDATED_AT,
  entity_picture: '/api/media_player_proxy/media_player.speaker?token=abc',
};

const EPISODE = {
  media_content_type: 'tvshow',
  media_title: 'Half Loop',
  media_series_title: 'Severance',
  media_season: 1,
  media_episode: 2,
  media_duration: 3202,
  media_position: 346,
  media_position_updated_at: UPDATED_AT,
  entity_picture: '/api/media_player_proxy/media_player.tv?token=def',
};

const MOVIE = {
  media_content_type: 'movie',
  media_title: '12 Years a Slave',
  media_duration: 8050,
  media_position: 5,
  media_position_updated_at: UPDATED_AT,
};

const select = (data: EntityData) => selectNowPlaying(data, [TV, SPEAKER], HA_URL);

describe('selectNowPlaying', () => {
  test('returns undefined when no configured player is playing', () => {
    const data = [player(TV, 'idle', {}), player(SPEAKER, 'paused', MUSIC)];

    expect(select(data)).toBeUndefined();
  });

  test('ignores players that are not configured', () => {
    const data = [player('media_player.other', 'playing', MUSIC)];

    expect(select(data)).toBeUndefined();
  });

  test('prefers the earlier configured player when several are playing', () => {
    const data = [player(SPEAKER, 'playing', MUSIC), player(TV, 'playing', EPISODE)];

    expect(select(data)?.entityId).toBe(TV);
  });

  test('falls back to a later player when the earlier one is not playing', () => {
    const data = [player(TV, 'unavailable', {}), player(SPEAKER, 'playing', MUSIC)];

    expect(select(data)?.entityId).toBe(SPEAKER);
  });

  test('maps music to title, artist · album, picture and timing', () => {
    const nowPlaying = select([player(SPEAKER, 'playing', MUSIC)]);

    expect(nowPlaying).toEqual<NowPlaying>({
      entityId: SPEAKER,
      kind: 'music',
      title: 'Song',
      subtitle: 'Artist · Album',
      pictureUrl: `${ HA_URL }/api/media_player_proxy/media_player.speaker?token=abc`,
      duration: 166,
      position: 10,
      positionUpdatedAt: Date.parse(UPDATED_AT),
    });
  });

  test('maps an episode to series title and season, episode and episode name', () => {
    const nowPlaying = select([player(TV, 'playing', EPISODE)]);

    expect(nowPlaying).toMatchObject({ kind: 'tvshow', title: 'Severance', subtitle: 'S1 E2 · Half Loop' });
  });

  test('maps a movie to its title with no subtitle and no picture when none is reported', () => {
    const nowPlaying = select([player(TV, 'playing', MOVIE)]);

    expect(nowPlaying).toMatchObject({ kind: 'movie', title: '12 Years a Slave', subtitle: '' });
    expect(nowPlaying?.pictureUrl).toBeUndefined();
  });

  test('leaves out missing subtitle parts', () => {
    const data = [
      player(SPEAKER, 'playing', { ...MUSIC, media_album_name: undefined }),
      player(TV, 'playing', { ...EPISODE, media_season: undefined, media_title: undefined }),
    ];

    expect(selectNowPlaying(data, [SPEAKER], HA_URL)?.subtitle).toBe('Artist');
    expect(selectNowPlaying(data, [TV], HA_URL)?.subtitle).toBe('E2');
  });

  test('falls back to the episode title when the series title is missing', () => {
    const nowPlaying = select([player(TV, 'playing', { ...EPISODE, media_series_title: undefined })]);

    expect(nowPlaying).toMatchObject({ title: 'Half Loop', subtitle: 'S1 E2' });
  });

  test('treats an episode content type, or any series title, as a TV show', () => {
    const episode = select([player(TV, 'playing', { ...EPISODE, media_content_type: 'episode' })]);
    const video = select([player(TV, 'playing', { ...EPISODE, media_content_type: 'video' })]);

    expect(episode).toMatchObject({ kind: 'tvshow', title: 'Severance' });
    expect(video).toMatchObject({ kind: 'tvshow', title: 'Severance' });
  });

  test('accepts season and episode numbers sent as strings', () => {
    const nowPlaying = select([player(TV, 'playing', { ...EPISODE, media_season: '1', media_episode: '2' })]);

    expect(nowPlaying?.subtitle).toBe('S1 E2 · Half Loop');
  });

  test('treats a video without a series title as a movie', () => {
    const nowPlaying = select([player(TV, 'playing', { ...MOVIE, media_content_type: 'video' })]);

    expect(nowPlaying?.kind).toBe('movie');
  });

  test('builds no picture URL when the HA URL is missing', () => {
    const nowPlaying = selectNowPlaying([player(SPEAKER, 'playing', MUSIC)], [SPEAKER], undefined);

    expect(nowPlaying?.pictureUrl).toBeUndefined();
  });

  test('falls back to last_updated when the position timestamp is invalid', () => {
    const nowPlaying = select([player(SPEAKER, 'playing', { ...MUSIC, media_position_updated_at: 'nope' })]);

    expect(nowPlaying?.positionUpdatedAt).toBe(Date.parse(UPDATED_AT));
  });

  test('reports no duration when the position is missing, so no progress is shown', () => {
    const nowPlaying = select([player(SPEAKER, 'playing', { ...MUSIC, media_position: undefined })]);

    expect(nowPlaying?.duration).toBeUndefined();
  });

  test('treats unknown content types as music', () => {
    const nowPlaying = select([player(SPEAKER, 'playing', { ...MUSIC, media_content_type: 'podcast' })]);

    expect(nowPlaying?.kind).toBe('music');
  });

  test('skips a playing player that reports no title', () => {
    const data = [player(TV, 'playing', { media_content_type: 'movie' }), player(SPEAKER, 'playing', MUSIC)];

    expect(select(data)?.entityId).toBe(SPEAKER);
  });

  test('leaves duration undefined when it is missing or not positive', () => {
    const missing = select([player(SPEAKER, 'playing', { ...MUSIC, media_duration: undefined })]);
    const zero = select([player(SPEAKER, 'playing', { ...MUSIC, media_duration: 0 })]);

    expect(missing?.duration).toBeUndefined();
    expect(zero?.duration).toBeUndefined();
  });

  test('uses an absolute picture URL as is', () => {
    const picture = 'https://example.com/cover.jpg';

    const nowPlaying = select([player(SPEAKER, 'playing', { ...MUSIC, entity_picture: picture })]);

    expect(nowPlaying?.pictureUrl).toBe(picture);
  });
});

describe('playbackPosition', () => {
  const base: NowPlaying = {
    entityId: SPEAKER,
    kind: 'music',
    title: 'Song',
    subtitle: '',
    duration: 100,
    position: 10,
    positionUpdatedAt: Date.parse(UPDATED_AT),
  };

  test('adds the time since the position was reported', () => {
    const now = Date.parse(UPDATED_AT) + 15_000;

    expect(playbackPosition(base, now)).toBe(25);
  });

  test('does not go past the duration', () => {
    const now = Date.parse(UPDATED_AT) + 500_000;

    expect(playbackPosition(base, now)).toBe(100);
  });

  test('does not go below the reported position when the clock is behind', () => {
    const now = Date.parse(UPDATED_AT) - 5_000;

    expect(playbackPosition(base, now)).toBe(10);
  });
});

describe('formatDuration', () => {
  test.each([
    [0, '0:00'],
    [9.9, '0:09'],
    [166, '2:46'],
    [3202, '53:22'],
    [8050, '2:14:10'],
  ])('formats %s seconds as %s', (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected);
  });
});
