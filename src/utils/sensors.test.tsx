import { describe, expect, test } from 'vitest';
import { HassEntity } from 'home-assistant-js-websocket';
import { extractSensorData, formatSensorValue } from './sensors.ts';
import { EntityData, Sensor } from '../types/sensors.ts';

const SENSORS: Sensor[] = [
  { valueKey: 'sensor.temperature', icon: <span/>, type: 'temperature' },
  { valueKey: 'sensor.washer', icon: <span/>, type: 'string', hideWhenEmpty: true },
];

const entity = (entityId: string, state: string): [string, HassEntity] => [
  entityId,
  { entity_id: entityId, state, attributes: {}, last_changed: '', last_updated: '', context: { id: '', user_id: null, parent_id: null } },
];

const visibleKeys = (data: EntityData) => extractSensorData(data, SENSORS).map((sensor) => sensor.valueKey);

describe('extractSensorData', () => {
  test('attaches the entity state as the value', () => {
    const [temperature] = extractSensorData([entity('sensor.temperature', '21.5')], SENSORS);

    expect(temperature.value).toBe('21.5');
  });

  test('shows a hide-when-empty sensor that has a value', () => {
    expect(visibleKeys([entity('sensor.washer', '12:45')])).toEqual(['sensor.temperature', 'sensor.washer']);
  });

  test.each<[string, EntityData]>([
    ['missing from the data', []],
    ['an empty state', [entity('sensor.washer', '')]],
    ['unknown', [entity('sensor.washer', 'unknown')]],
    ['unavailable', [entity('sensor.washer', 'unavailable')]],
    ['a dash (washer idle)', [entity('sensor.washer', '-')]],
  ])('hides a hide-when-empty sensor that is %s', (_, data) => {
    expect(visibleKeys(data)).toEqual(['sensor.temperature']);
  });

  test('keeps other sensors even when they have no value', () => {
    expect(visibleKeys([entity('sensor.temperature', 'unavailable')])).toEqual(['sensor.temperature']);
  });
});

describe('formatSensorValue', () => {
  test.each([
    ['temperature', '24.09', '24.1°'],
    ['temperature', '-1.26', '-1.3°'],
    ['temperature', '-0.04', '0.0°'],
    ['humidity', '51.95', '52%'],
    ['string', '12:45', '12:45'],
    ['temperature', 'unavailable', 'unavailable'],
    ['humidity', undefined, ''],
  ])('formats a %s value %s as %s', (type, value, expected) => {
    expect(formatSensorValue(type, value)).toBe(expected);
  });
});
