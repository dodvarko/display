import { Sensors } from '../const/sensors.tsx';
import { EntityData, Sensor, SensorWithValue } from '../types/sensors.ts';

// The washer's finish-time sensor reports '-' while the washer is idle.
const EMPTY_STATES = ['', '-', 'unknown', 'unavailable'];

const isEmpty = (value: string | undefined): boolean => value === undefined || EMPTY_STATES.includes(value);

const VALUE_FORMATTERS: Partial<Record<string, (value: number) => string>> = {
  // Adding 0 turns a rounded -0 into 0, so a reading just below zero shows 0.0° instead of -0.0°.
  temperature: (value) => `${ (Math.round(value * 10) / 10 + 0).toFixed(1) }°`,
  humidity: (value) => `${ Math.round(value) }%`,
};

export const formatSensorValue = (type: string, value: string | undefined): string => {
  if (value === undefined) {
    return '';
  }

  const format = VALUE_FORMATTERS[type];
  const numeric = Number(value);
  return format && value !== '' && Number.isFinite(numeric) ? format(numeric) : value;
};

export const extractSensorData = (data: EntityData, sensors: Sensor[] = Sensors): SensorWithValue[] => {
  return sensors
    .map((sensor) => ({
      ...sensor,
      value: data.find(([entityId]) => entityId === sensor.valueKey)?.[1].state
    }))
    .filter((sensor) => !(sensor.hideWhenEmpty && isEmpty(sensor.value)));
};
