/** What a now-playing card shows; drives the artwork shape and the placeholder icon. */
export type MediaKind = 'music' | 'tvshow' | 'movie';

export type NowPlaying = {
  entityId: string;
  kind: MediaKind;
  title: string;
  /** Empty when there is nothing to show under the title. */
  subtitle: string;
  /** Absolute artwork URL, or undefined when the player has none. */
  pictureUrl?: string;
  /** Seconds; undefined when the player reports no usable duration or no position (progress unknown). */
  duration?: number;
  /** Seconds, as last reported by the player. */
  position: number;
  /** Epoch ms when `position` was reported. */
  positionUpdatedAt: number;
};
