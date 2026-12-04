import { Sensor } from '../types/sensors.ts';
import {
  PiClockDuotone,
  PiDropHalfBottomDuotone,
  PiHouseLineDuotone,
  PiWashingMachineDuotone
} from 'react-icons/pi';
import { TbBuildingCommunity } from 'react-icons/tb';

export const Sensors: Sensor[] = [
  {
    valueKey: 'sensor.time',
    icon: <PiClockDuotone className="text-neutral-400"/>,
    type: 'string'
  },
  {
    valueKey: 'sensor.teplomer_obyvak_temperature',
    icon: <PiHouseLineDuotone className="text-amber-400"/>,
    type: 'temperature'
  },
  {
    valueKey: 'sensor.teplomer_obyvak_humidity',
    icon: <PiDropHalfBottomDuotone className="text-sky-400"/>,
    type: 'humidity'
  },
  {
    valueKey: 'sensor.teplomer_balkon_temperature',
    icon: <TbBuildingCommunity className="text-amber-400"/>,
    type: 'temperature'
  },
  {
    valueKey: 'sensor.pracka_finish_time',
    icon: <PiWashingMachineDuotone className="text-neutral-400"/>,
    type: 'string',
    hideWhenEmpty: true
  },
];
