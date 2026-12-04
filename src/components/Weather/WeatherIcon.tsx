import { IconType } from 'react-icons';
import {
  PiCloudDuotone,
  PiCloudFogDuotone,
  PiCloudLightningDuotone,
  PiCloudRainDuotone,
  PiCloudSnowDuotone,
  PiCloudSunDuotone,
  PiMoonDuotone,
  PiQuestionDuotone,
  PiSunDuotone,
  PiWarningDuotone,
  PiWindDuotone
} from 'react-icons/pi';
import { WeatherIconKind } from '../../types/weather.ts';

type IconStyle = {
  Icon: IconType;
  colorClass: string;
};

const ICON_STYLES: Record<WeatherIconKind, IconStyle> = {
  'sun': { Icon: PiSunDuotone, colorClass: 'text-amber-400' },
  'moon': { Icon: PiMoonDuotone, colorClass: 'text-neutral-300' },
  'partly-cloudy': { Icon: PiCloudSunDuotone, colorClass: 'text-amber-300' },
  'cloud': { Icon: PiCloudDuotone, colorClass: 'text-neutral-400' },
  'rain': { Icon: PiCloudRainDuotone, colorClass: 'text-sky-400' },
  'snow': { Icon: PiCloudSnowDuotone, colorClass: 'text-neutral-100' },
  'storm': { Icon: PiCloudLightningDuotone, colorClass: 'text-amber-400' },
  'fog': { Icon: PiCloudFogDuotone, colorClass: 'text-neutral-400' },
  'wind': { Icon: PiWindDuotone, colorClass: 'text-neutral-300' },
  'exceptional': { Icon: PiWarningDuotone, colorClass: 'text-red-400' },
  'unknown': { Icon: PiQuestionDuotone, colorClass: 'text-neutral-500' },
};

type WeatherIconProps = {
  kind: WeatherIconKind;
  /** Centre of the icon in the parent SVG's coordinates. */
  cx: number;
  cy: number;
  size: number;
};

/** A weather icon placed inside an SVG chart. */
const WeatherIcon = ({ kind, cx, cy, size }: WeatherIconProps) => {
  const { Icon, colorClass } = ICON_STYLES[kind];
  return <Icon x={ cx - size / 2 } y={ cy - size / 2 } size={ size } className={ colorClass }/>;
};

export default WeatherIcon;
