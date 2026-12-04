import { HourlyChart, HourlyChartColumn, HourlyForecastEntry, WeatherIconKind } from '../types/weather.ts';

export type ChartLayout = {
  hours: number;
  width: number;
  /** y of the warmest hour. */
  lineTop: number;
  /** y of the coldest hour. */
  lineBottom: number;
  rainMaxHeight: number;
  /** Rain bars scale against at least this many mm, so drizzle stays small. */
  rainScaleFloorMm: number;
};


/** Home Assistant weather conditions: https://www.home-assistant.io/integrations/weather/ */
const CONDITION_ICON_KINDS: Partial<Record<string, WeatherIconKind>> = {
  'clear-night': 'moon',
  'cloudy': 'cloud',
  'fog': 'fog',
  'hail': 'snow',
  'lightning': 'storm',
  'lightning-rainy': 'storm',
  'partlycloudy': 'partly-cloudy',
  'pouring': 'rain',
  'rainy': 'rain',
  'snowy': 'snow',
  'snowy-rainy': 'snow',
  'sunny': 'sun',
  'windy': 'wind',
  'windy-variant': 'wind',
  'exceptional': 'exceptional',
};

export const conditionToIconKind = (condition: string): WeatherIconKind =>
  CONDITION_ICON_KINDS[condition] ?? 'unknown';

/** Start of the current local hour (correct for half-hour timezones too). */
const startOfHour = (date: Date): number => new Date(date).setMinutes(0, 0, 0);

const upcomingHours = (forecast: HourlyForecastEntry[], now: Date, hours: number): HourlyForecastEntry[] => {
  const currentHour = startOfHour(now);
  return forecast
    // Forecast data comes from HA unvalidated; an hour without a temperature would break the line.
    .filter((entry) => Number.isFinite(entry.temperature))
    .filter((entry) => new Date(entry.datetime).getTime() >= currentHour)
    .slice(0, hours);
};

const temperatureScale = (entries: HourlyForecastEntry[], layout: ChartLayout) => {
  const temperatures = entries.map((entry) => entry.temperature);
  const min = Math.min(...temperatures);
  const range = Math.max(...temperatures) - min;
  const bandHeight = layout.lineBottom - layout.lineTop;

  return (temperature: number): number => range === 0
    ? layout.lineTop + bandHeight / 2
    : layout.lineBottom - ((temperature - min) / range) * bandHeight;
};

const rainScale = (entries: HourlyForecastEntry[], layout: ChartLayout) => {
  const wettest = Math.max(layout.rainScaleFloorMm, ...entries.map((entry) => entry.precipitation ?? 0));
  return (precipitation: number): number => (precipitation / wettest) * layout.rainMaxHeight;
};

export const buildHourlyChart = (forecast: HourlyForecastEntry[], now: Date, layout: ChartLayout): HourlyChart => {
  const columnWidth = layout.width / layout.hours;
  const entries = upcomingHours(forecast, now, layout.hours);
  const toTemperatureY = temperatureScale(entries, layout);
  const toRainHeight = rainScale(entries, layout);

  const columns: HourlyChartColumn[] = entries.map((entry, index) => {
    const precipitation = entry.precipitation ?? 0;
    return {
      datetime: entry.datetime,
      x: columnWidth * index + columnWidth / 2,
      icon: conditionToIconKind(entry.condition),
      hourLabel: String(new Date(entry.datetime).getHours()),
      temperatureLabel: `${ Math.round(entry.temperature) }°`,
      temperatureY: toTemperatureY(entry.temperature),
      precipitation,
      rainHeight: toRainHeight(precipitation),
    };
  });

  return {
    columnWidth,
    columns,
    temperaturePoints: columns.map((column) => `${ column.x },${ column.temperatureY }`).join(' '),
  };
};
