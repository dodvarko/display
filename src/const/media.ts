const DEFAULT_MEDIA_ENTITIES = ['media_player.oled55b9sla', 'media_player.living_room'];

/** Media players in priority order; the first one playing gets the now-playing card. */
export const mediaEntities: string[] = (() => {
  const configured = (import.meta.env.VITE_MEDIA_ENTITIES ?? '')
    .split(',')
    .map((entityId: string) => entityId.trim())
    // Also drops an unset placeholder, which survives env.sh substitution as the raw DISPLAY_APP_ name.
    .filter((entityId: string) => entityId.startsWith('media_player.'));
  return configured.length > 0 ? configured : DEFAULT_MEDIA_ENTITIES;
})();
