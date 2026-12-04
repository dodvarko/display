import { SensorWithValue } from '../../types/sensors.ts';
import { formatSensorValue } from '../../utils/sensors.ts';

type SensorProps = {
  sensor: SensorWithValue;
}

const Sensor = ({ sensor }: SensorProps) => {
  return (
    <div className="flex flex-col justify-center items-center gap-4">
      <div className="text-8xl">{ sensor.icon }</div>
      <h2 className="text-7xl text-neutral-200">{ formatSensorValue(sensor.type, sensor.value) }</h2>
    </div>
  );
};

export default Sensor;
