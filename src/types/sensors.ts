import { ReactElement } from 'react';
import { HassEntity } from 'home-assistant-js-websocket';

export type EntityData = Array<[string, HassEntity]>;

export type Sensor = {
  icon: ReactElement;
  valueKey: string;
  type: string;
  /** Hide the sensor while its state is missing, empty, unknown or unavailable. */
  hideWhenEmpty?: boolean;
}

export type SensorWithValue = Sensor & {
  value?: string;
}

