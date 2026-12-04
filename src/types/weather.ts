/** One hour of a Home Assistant hourly weather forecast (`weather/subscribe_forecast`). */
export type HourlyForecastEntry = {
  datetime: string;
  condition: string;
  temperature: number;
  precipitation?: number;
};

export type WeatherIconKind =
  | 'sun'
  | 'moon'
  | 'partly-cloudy'
  | 'cloud'
  | 'rain'
  | 'snow'
  | 'storm'
  | 'fog'
  | 'wind'
  | 'exceptional'
  | 'unknown';

export type HourlyChartColumn = {
  datetime: string;
  x: number;
  icon: WeatherIconKind;
  hourLabel: string;
  temperatureLabel: string;
  temperatureY: number;
  precipitation: number;
  rainHeight: number;
};

export type HourlyChart = {
  columnWidth: number;
  columns: HourlyChartColumn[];
  /** SVG polyline `points` for the temperature line. */
  temperaturePoints: string;
};
