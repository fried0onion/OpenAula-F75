import { describe, expect, it } from 'vitest';
import { parseBatteryLevel } from '../src/services/bluetoothBattery';

const view = (...bytes: number[]) => new DataView(Uint8Array.from(bytes).buffer);

describe('Bluetooth Battery Level parsing', () => {
  it('reads percentage values from the first byte', () => {
    expect(parseBatteryLevel(view(0))).toBe(0);
    expect(parseBatteryLevel(view(42))).toBe(42);
    expect(parseBatteryLevel(view(100))).toBe(100);
  });

  it('rejects out-of-range and missing values', () => {
    expect(parseBatteryLevel(view(101))).toBeNull();
    expect(parseBatteryLevel(view())).toBeNull();
    expect(parseBatteryLevel(null)).toBeNull();
    expect(parseBatteryLevel(undefined)).toBeNull();
  });
});
