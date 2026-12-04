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
```

The weather page subscribes to the hourly forecast of `DISPLAY_APP_WEATHER_ENTITY` directly,
so the weather entity does not need to be in the whitelist.
