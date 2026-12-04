import { describe, expect, test } from 'vitest';
import { buildHourlyChart, ChartLayout, conditionToIconKind } from './weather.ts';
import { HourlyForecastEntry } from '../types/weather.ts';

const LAYOUT: ChartLayout = {
  hours: 3,
  width: 300,
  lineTop: 100,
  lineBottom: 200,
  rainMaxHeight: 50,
  rainScaleFloorMm: 2,
};

const hourIso = (hour: number) => new Date(Date.UTC(2026, 11, 4, hour)).toISOString();

const entry = (hour: number, overrides: Partial<HourlyForecastEntry> = {}): HourlyForecastEntry => ({
  datetime: hourIso(hour),
  condition: 'sunny',
  temperature: 5,
  precipitation: 0,
  ...overrides,
});

const NOW = new Date(Date.UTC(2026, 11, 4, 10, 30));

describe('buildHourlyChart', () => {
  test('returns no columns for an empty forecast', () => {
    const chart = buildHourlyChart([], NOW, LAYOUT);

    expect(chart.columns).toEqual([]);
    expect(chart.temperaturePoints).toBe('');
  });

  test('drops hours before the current hour and keeps the configured count', () => {
    const forecast = [8, 9, 10, 11, 12, 13].map((hour) => entry(hour));

    const chart = buildHourlyChart(forecast, NOW, LAYOUT);

    expect(chart.columns.map((column) => column.datetime)).toEqual([hourIso(10), hourIso(11), hourIso(12)]);
  });

  test('skips hours without a usable temperature', () => {
    const forecast = [
      entry(10),
      { ...entry(11), temperature: null as unknown as number },
      { ...entry(12), temperature: undefined as unknown as number },
      entry(13),
    ];

    const chart = buildHourlyChart(forecast, NOW, LAYOUT);

    expect(chart.columns.map((column) => column.datetime)).toEqual([hourIso(10), hourIso(13)]);
    expect(chart.temperaturePoints).not.toContain('NaN');
  });

  test('places columns at the centre of equal-width slots', () => {
    const forecast = [10, 11, 12].map((hour) => entry(hour));

    const chart = buildHourlyChart(forecast, NOW, LAYOUT);

    expect(chart.columnWidth).toBe(100);
    expect(chart.columns.map((column) => column.x)).toEqual([50, 150, 250]);
  });

  test('scales temperature between line bottom (min) and line top (max), including below zero', () => {
    const forecast = [
      entry(10, { temperature: -4 }),
      entry(11, { temperature: 0 }),
      entry(12, { temperature: 4 }),
    ];

    const chart = buildHourlyChart(forecast, NOW, LAYOUT);

    expect(chart.columns.map((column) => column.temperatureY)).toEqual([200, 150, 100]);
    expect(chart.temperaturePoints).toBe('50,200 150,150 250,100');
  });

  test('draws a flat line in the middle of the band when the temperature does not change', () => {
    const forecast = [10, 11, 12].map((hour) => entry(hour, { temperature: 3 }));

    const chart = buildHourlyChart(forecast, NOW, LAYOUT);

    expect(chart.columns.map((column) => column.temperatureY)).toEqual([150, 150, 150]);
  });

  test('scales rain against the floor so light rain stays small', () => {
    const forecast = [
      entry(10, { precipitation: 0 }),
      entry(11, { precipitation: 0.5 }),
      entry(12, { precipitation: 1 }),
    ];

    const chart = buildHourlyChart(forecast, NOW, LAYOUT);

    expect(chart.columns.map((column) => column.rainHeight)).toEqual([0, 12.5, 25]);
  });

  test('scales rain against the wettest hour when it exceeds the floor', () => {
    const forecast = [
      entry(10, { precipitation: 4 }),
      entry(11, { precipitation: 2 }),
      entry(12, { precipitation: undefined }),
    ];

    const chart = buildHourlyChart(forecast, NOW, LAYOUT);

    expect(chart.columns.map((column) => column.rainHeight)).toEqual([50, 25, 0]);
    expect(chart.columns.map((column) => column.precipitation)).toEqual([4, 2, 0]);
  });

  test('rounds temperature for display and maps condition to an icon and local hour label', () => {
    const forecast = [entry(10, { temperature: 2.6, condition: 'rainy' })];

    const [column] = buildHourlyChart(forecast, NOW, LAYOUT).columns;

    expect(column.temperatureLabel).toBe('3°');
    expect(column.icon).toBe('rain');
    expect(column.hourLabel).toBe(String(new Date(hourIso(10)).getHours()));
  });
});

describe('conditionToIconKind', () => {
  test.each([
    ['sunny', 'sun'],
    ['clear-night', 'moon'],
    ['partlycloudy', 'partly-cloudy'],
    ['cloudy', 'cloud'],
    ['rainy', 'rain'],
    ['pouring', 'rain'],
    ['snowy-rainy', 'snow'],
    ['hail', 'snow'],
    ['lightning-rainy', 'storm'],
    ['fog', 'fog'],
    ['windy-variant', 'wind'],
    ['exceptional', 'exceptional'],
    ['something-new', 'unknown'],
  ])('maps %s to %s', (condition, kind) => {
    expect(conditionToIconKind(condition)).toBe(kind);
  });
});
