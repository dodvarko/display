import { useData } from '../../providers/data.provider.tsx';
import { buildHourlyChart, ChartLayout } from '../../utils/weather.ts';
import { HourlyChartColumn } from '../../types/weather.ts';
import WeatherIcon from './WeatherIcon.tsx';

const WIDTH = 1920;
const HEIGHT = 480;

const ICON_Y = 72;
const ICON_SIZE = 104;
const TEMPERATURE_LABEL_Y = 190;
const TEMPERATURE_FONT_SIZE = 76;
const TEMPERATURE_LINE_WIDTH = 6;
const POINT_RADIUS = 9;
const RAIN_BASE_Y = 405;
const RAIN_BASELINE_WIDTH = 2;
const RAIN_BAR_WIDTH_RATIO = 0.4;
const RAIN_BAR_CORNER_RADIUS = 6;
const RAIN_LABEL_GAP = 10;
const RAIN_FONT_SIZE = 32;
const MIN_VISIBLE_RAIN_MM = 0.05;
const HOUR_LABEL_Y = 466;
const HOUR_FONT_SIZE = 52;

const LAYOUT: ChartLayout = {
  hours: 8,
  width: WIDTH,
  // The tallest rain bar plus its label must stay below lineBottom + POINT_RADIUS.
  lineTop: 225,
  lineBottom: 300,
  rainMaxHeight: 50,
  rainScaleFloorMm: 2,
};

const formatMm = (precipitation: number): string => precipitation.toFixed(1);

type RainBarProps = {
  column: HourlyChartColumn;
  barWidth: number;
};

const RainBar = ({ column, barWidth }: RainBarProps) => {
  // Hide amounts that would be labelled "0.0".
  if (column.precipitation < MIN_VISIBLE_RAIN_MM) {
    return null;
  }

  return (
    <>
      <rect x={ column.x - barWidth / 2 } y={ RAIN_BASE_Y - column.rainHeight }
            width={ barWidth } height={ column.rainHeight } rx={ RAIN_BAR_CORNER_RADIUS }
            className="fill-sky-500"/>
      <text x={ column.x } y={ RAIN_BASE_Y - column.rainHeight - RAIN_LABEL_GAP }
            textAnchor="middle" fontSize={ RAIN_FONT_SIZE } className="fill-sky-300">
        { formatMm(column.precipitation) }
      </text>
    </>
  );
};

const HourlyForecast = () => {
  const { forecast } = useData();
  // Not memoised on purpose: the page remounts on every rotation and "now" must stay current.
  const chart = buildHourlyChart(forecast, new Date(), LAYOUT);

  if (chart.columns.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-5xl text-neutral-500">
        No forecast
      </div>
    );
  }

  const barWidth = chart.columnWidth * RAIN_BAR_WIDTH_RATIO;

  return (
    <svg viewBox={ `0 0 ${ WIDTH } ${ HEIGHT }` } className="w-full h-full" role="img" aria-label="Hourly forecast">
      <line x1={ 0 } x2={ WIDTH } y1={ RAIN_BASE_Y } y2={ RAIN_BASE_Y }
            strokeWidth={ RAIN_BASELINE_WIDTH } className="stroke-neutral-800"/>
      <polyline points={ chart.temperaturePoints } fill="none" strokeWidth={ TEMPERATURE_LINE_WIDTH }
                strokeLinejoin="round" strokeLinecap="round" className="stroke-amber-400"/>
      { chart.columns.map((column) => (
        <g key={ column.datetime }>
          <WeatherIcon kind={ column.icon } cx={ column.x } cy={ ICON_Y } size={ ICON_SIZE }/>
          <text x={ column.x } y={ TEMPERATURE_LABEL_Y } textAnchor="middle" fontSize={ TEMPERATURE_FONT_SIZE }
                className="fill-neutral-200">
            { column.temperatureLabel }
          </text>
          <circle cx={ column.x } cy={ column.temperatureY } r={ POINT_RADIUS } className="fill-amber-400"/>
          <RainBar column={ column } barWidth={ barWidth }/>
          <text x={ column.x } y={ HOUR_LABEL_Y } textAnchor="middle" fontSize={ HOUR_FONT_SIZE }
                className="fill-neutral-400">
            { column.hourLabel }
          </text>
        </g>
      )) }
    </svg>
  );
};

export default HourlyForecast;
