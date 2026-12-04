import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import {
  Connection,
  createConnection,
  createLongLivedTokenAuth,
  subscribeEntities,
} from 'home-assistant-js-websocket';
import { EntityData } from '../types/sensors.ts';
import { HourlyForecastEntry } from '../types/weather.ts';
import { mediaEntities } from '../const/media.ts';

const DEFAULT_WEATHER_ENTITY = 'weather.bytecek';
const FORECAST_RETRY_MS = 60 * 1000;
const FORECAST_RENEW_MS = 60 * 60 * 1000;
const RETRY_FOREVER = -1;

export type DataProviderState = {
  data: EntityData;
  forecast: HourlyForecastEntry[];
};

type ForecastEvent = {
  forecast: HourlyForecastEntry[] | null;
};

const DataProviderContext = createContext<DataProviderState>({
  data: [],
  forecast: [],
});

type DataProviderProps = {
  children: ReactNode;
};

const whitelist: string[] = import.meta.env.VITE_ENTITY_WHITELIST?.split(',') || [];

const weatherEntity = (): string => {
  const configured = import.meta.env.VITE_WEATHER_ENTITY;
  // An unset placeholder survives env.sh substitution as the raw DISPLAY_APP_ name.
  return configured?.startsWith('weather.') ? configured : DEFAULT_WEATHER_ENTITY;
};

const subscribedEntities = new Set([...whitelist, ...mediaEntities]);

/**
 * Runs `action` after `delayMs`, unless the connection was closed or has reconnected meanwhile.
 * After a reconnect the socket changes and the `ready` handler has already subscribed again.
 */
const laterOnSameSocket = (connection: Connection, delayMs: number, action: () => void): void => {
  const socket = connection.socket;
  setTimeout(() => {
    if (!connection.closeRequested && connection.socket === socket) {
      action();
    }
  }, delayMs);
};

/**
 * Subscribes to the hourly forecast, retrying until HA accepts, and renews the subscription every
 * hour. Renewal covers an integration reload, which silently ends HA's forecast listener while the
 * socket stays up. Resubscription after a reconnect is handled by the caller on the connection's
 * `ready` event, because the library's built-in resubscribe gives up for good when the weather
 * integration has not loaded yet after an HA restart.
 */
const subscribeHourlyForecast = async (
  connection: Connection,
  onForecast: (forecast: HourlyForecastEntry[]) => void,
): Promise<void> => {
  const resubscribe = () => void subscribeHourlyForecast(connection, onForecast);
  try {
    const unsubscribe = await connection.subscribeMessage<ForecastEvent>(
      (event) => onForecast(event.forecast ?? []),
      { type: 'weather/subscribe_forecast', entity_id: weatherEntity(), forecast_type: 'hourly' },
      { resubscribe: false },
    );
    laterOnSameSocket(connection, FORECAST_RENEW_MS, () => {
      unsubscribe().catch((error: unknown) => console.error('Error renewing the hourly forecast:', error));
      resubscribe();
    });
  } catch (error) {
    console.error(`Error subscribing to the hourly forecast of ${ weatherEntity() }, retrying:`, error);
    laterOnSameSocket(connection, FORECAST_RETRY_MS, resubscribe);
  }
};

const openConnection = async (): Promise<Connection | undefined> => {
  try {
    const auth = createLongLivedTokenAuth(
      import.meta.env.VITE_HA_URL,
      import.meta.env.VITE_HA_TOKEN,
    );
    // Keep trying when HA is down while the display boots.
    return await createConnection({ auth, setupRetry: RETRY_FOREVER });
  } catch (error) {
    console.error('Error connecting to Home Assistant:', error);
    return undefined;
  }
};

const connectToHomeAssistant = async (
  onEntities: (data: EntityData) => void,
  onForecast: (forecast: HourlyForecastEntry[]) => void,
): Promise<Connection | undefined> => {
  const connection = await openConnection();
  if (!connection) {
    return undefined;
  }

  subscribeEntities(connection, (entities) => {
    onEntities(Object.entries(entities).filter(([entityId]) => subscribedEntities.has(entityId)));
  });

  // Not awaited: a subscribe in flight during a socket drop never settles, and cleanup needs the connection.
  connection.addEventListener('ready', () => void subscribeHourlyForecast(connection, onForecast));
  void subscribeHourlyForecast(connection, onForecast);

  return connection;
};

export function DataProvider({
                               children
                             }: DataProviderProps) {
  const [data, setData] = useState<EntityData>([]);
  const [forecast, setForecast] = useState<HourlyForecastEntry[]>([]);

  useEffect(() => {
    const connecting = connectToHomeAssistant(setData, setForecast);

    // Closing the connection ends all of its subscriptions.
    return () => {
      void connecting.then((connection) => connection?.close());
    };
  }, []);

  return (
    <DataProviderContext.Provider value={ { data, forecast } }>
      { children }
    </DataProviderContext.Provider>
  );
}

export const useData = () => {
  const context = useContext(DataProviderContext);
  if (context === undefined) {
    throw new Error('useData must be within DataProvider');
  }

  return context;
};
