import { SensorWithValue } from '../../types/sensors.ts';
import { formatSensorValue } from '../../utils/sensors.ts';

type SensorProps = {
  sensor: SensorWithValue;
  /** Smaller, for the top row while the now-playing card is shown. */
  compact?: boolean;
}

const Sensor = ({ sensor, compact = false }: SensorProps) => {
  return (
    <div className={ `flex items-center ${ compact ? 'gap-4' : 'gap-6' }` }>
      <div className={ compact ? 'text-7xl' : 'text-8xl' }>{ sensor.icon }</div>
      <h2 className="text-[80px] leading-none text-neutral-200">
        { formatSensorValue(sensor.type, sensor.value) }
      </h2>
    </div>
  );
};

export default Sensor;
