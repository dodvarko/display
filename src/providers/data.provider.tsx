import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import {
  Connection,
  createConnection,
  createLongLivedTokenAuth,
  subscribeEntities,
} from 'home-assistant-js-websocket';
import { EntityData } from '../types/sensors.ts';
import { HourlyForecastEntry } from '../types/weather.ts';

const DEFAULT_WEATHER_ENTITY = 'weather.bytecek';
const FORECAST_RETRY_MS = 60 * 1000;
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

/**
 * Subscribes to the hourly forecast, retrying until HA accepts. Resubscription after a reconnect is
 * handled by the caller on the connection's `ready` event, because the library's built-in resubscribe
 * gives up for good when the weather integration has not loaded yet after an HA restart.
 */
const subscribeHourlyForecast = async (
  connection: Connection,
  onForecast: (forecast: HourlyForecastEntry[]) => void,
): Promise<void> => {
  const socket = connection.socket;
  try {
    await connection.subscribeMessage<ForecastEvent>(
      (event) => onForecast(event.forecast ?? []),
      { type: 'weather/subscribe_forecast', entity_id: weatherEntity(), forecast_type: 'hourly' },
      { resubscribe: false },
    );
  } catch (error) {
    console.error(`Error subscribing to the hourly forecast of ${ weatherEntity() }, retrying:`, error);
    setTimeout(() => {
      // After a reconnect the socket changes and the `ready` handler has already subscribed again.
      if (!connection.closeRequested && connection.socket === socket) {
        void subscribeHourlyForecast(connection, onForecast);
      }
    }, FORECAST_RETRY_MS);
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
    onEntities(Object.entries(entities).filter(([entityId]) => whitelist.includes(entityId)));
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
