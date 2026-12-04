# Display

Docker compose configuration

```
    display:
      image: ghcr.io/dodvarko/display:<tag>
      restart: always
      container_name: display
      network_mode: host
      environment:
       - DISPLAY_APP_HA_URL=<url>
       - DISPLAY_APP_HA_TOKEN=<token>
       - DISPLAY_APP_ENTITY_WHITELIST=<comma,separated,entities>
       - DISPLAY_APP_ROTATION_SECONDS=<screen-rotation-interval>
       - DISPLAY_APP_WEATHER_ENTITY=<weather-entity, default weather.bytecek>
       - DISPLAY_APP_MEDIA_ENTITIES=<comma,separated,media-players, default media_player.oled55b9sla,media_player.living_room>
```

The weather page subscribes to the hourly forecast of `DISPLAY_APP_WEATHER_ENTITY` directly,
so the weather entity does not need to be in the whitelist.

The sensors page shows a now-playing card while one of `DISPLAY_APP_MEDIA_ENTITIES` is `playing`
(paused players are ignored). The list is in priority order: the first player that is playing wins.
These entities do not need to be in the whitelist either. Write comma-separated lists without spaces:
`env.sh` splits on whitespace, so anything after a space is dropped.
