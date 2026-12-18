/**
 * Read-only Bluetooth battery reader.
 *
 * This uses the standard BLE Battery Service (0x180F) / Battery Level
 * characteristic (0x2A19) via Web Bluetooth. It is intentionally isolated from
 * the WebHID controller and RGB service: it never writes to any characteristic
 * and never touches vendor GATT services.
 */

interface BluetoothCharacteristicLike extends EventTarget {
  value: DataView | null;
  readValue(): Promise<DataView>;
  startNotifications(): Promise<BluetoothCharacteristicLike>;
  stopNotifications(): Promise<BluetoothCharacteristicLike>;
}

interface BluetoothServiceLike {
  getCharacteristic(name: string): Promise<BluetoothCharacteristicLike>;
}

interface BluetoothServerLike {
  connected: boolean;
  connect(): Promise<BluetoothServerLike>;
  disconnect(): void;
  getPrimaryService(name: string): Promise<BluetoothServiceLike>;
}

interface BluetoothDeviceLike extends EventTarget {
  id: string;
  name?: string;
  gatt?: BluetoothServerLike;
}

interface BluetoothLike {
  requestDevice(options: {
    acceptAllDevices?: boolean;
    optionalServices?: string[];
    filters?: Array<{ namePrefix?: string }>;
  }): Promise<BluetoothDeviceLike>;
}

export interface BluetoothBatteryState {
  supported: boolean;
  isConnecting: boolean;
  isConnected: boolean;
  battery: number | null;
  deviceName: string | null;
  error: string | null;
}

const BATTERY_SERVICE = 'battery_service'; // 0x180F
const BATTERY_LEVEL = 'battery_level'; // 0x2A19

const getBluetooth = (): BluetoothLike | undefined => {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as Navigator & { bluetooth?: BluetoothLike }).bluetooth;
};

/** Parse a Battery Level characteristic value (uint8 percentage). */
export const parseBatteryLevel = (data: DataView | null | undefined): number | null => {
  if (!data || data.byteLength < 1) return null;
  const level = data.getUint8(0);
  return level <= 100 ? level : null;
};

class BluetoothBatteryService {
  private listeners = new Set<(state: BluetoothBatteryState) => void>();

  private device: BluetoothDeviceLike | null = null;

  private characteristic: BluetoothCharacteristicLike | null = null;

  private state: BluetoothBatteryState = {
    supported: Boolean(getBluetooth()),
    isConnecting: false,
    isConnected: false,
    battery: null,
    deviceName: null,
    error: null,
  };

  private handleValue = (event: Event) => {
    const target = event.target as BluetoothCharacteristicLike | null;
    this.applyValue(target?.value);
  };

  private handleDisconnected = () => {
    this.clearReferences();
    this.notify({
      isConnecting: false,
      isConnected: false,
      battery: null,
      deviceName: null,
      error: null,
    });
  };

  public getState(): BluetoothBatteryState {
    return { ...this.state };
  }

  public clearError() {
    if (this.state.error !== null) this.notify({ error: null });
  }

  public subscribe(listener: (state: BluetoothBatteryState) => void): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(patch: Partial<BluetoothBatteryState>) {
    this.state = { ...this.state, ...patch };
    const snapshot = this.getState();
    this.listeners.forEach((listener) => listener(snapshot));
  }

  private applyValue(data: DataView | null | undefined) {
    const level = parseBatteryLevel(data);
    if (level !== null && level !== this.state.battery) {
      this.notify({ battery: level });
    }
  }

  private clearReferences() {
    if (this.characteristic) {
      this.characteristic.removeEventListener('characteristicvaluechanged', this.handleValue);
    }
    if (this.device) {
      this.device.removeEventListener('gattserverdisconnected', this.handleDisconnected);
    }
    this.characteristic = null;
    this.device = null;
  }

  /**
   * Open the Web Bluetooth chooser and subscribe to the BLE Battery Level
   * characteristic. Read-only: no writeValue call exists in this service.
   */
  public async connect(): Promise<void> {
    const bluetooth = getBluetooth();
    if (!bluetooth) {
      this.notify({
        supported: false,
        error: 'Web Bluetooth is not available in this browser. Use Chrome, Edge or Opera over HTTPS or localhost.',
      });
      return;
    }
    if (this.state.isConnecting || this.state.isConnected) return;

    this.notify({ supported: true, isConnecting: true, error: null, battery: null });

    try {
      const device = await bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [BATTERY_SERVICE],
      });
      this.device = device;
      device.addEventListener('gattserverdisconnected', this.handleDisconnected);

      const server = await device.gatt?.connect();
      if (!server) throw new Error('Could not open the Bluetooth GATT connection.');

      const service = await server.getPrimaryService(BATTERY_SERVICE);
      const characteristic = await service.getCharacteristic(BATTERY_LEVEL);
      this.characteristic = characteristic;
      characteristic.addEventListener('characteristicvaluechanged', this.handleValue);

      this.notify({
        isConnecting: false,
        isConnected: true,
        deviceName: device.name || 'Bluetooth keyboard',
        error: null,
      });

      // Notifications can be fresher than readValue(), but some devices only
      // implement one of the two. Try both and tolerate either failing.
      try {
        await characteristic.startNotifications();
      } catch {
        /* notifications may be unavailable on some firmware */
      }
      try {
        const initial = await characteristic.readValue();
        this.applyValue(initial);
      } catch {
        /* notifications may still deliver the level later */
      }
    } catch (err) {
      this.clearReferences();
      const cancelled =
        typeof DOMException !== 'undefined' &&
        err instanceof DOMException &&
        err.name === 'NotFoundError';
      this.notify({
        isConnecting: false,
        isConnected: false,
        battery: null,
        deviceName: null,
        error: cancelled
          ? null
          : err instanceof Error
            ? err.message
            : 'Could not read the Bluetooth battery service.',
      });
    }
  }

  public async disconnect(): Promise<void> {
    const characteristic = this.characteristic;
    const device = this.device;
    this.clearReferences();
    try {
      await characteristic?.stopNotifications();
    } catch {
      /* ignore */
    }
    try {
      if (device?.gatt?.connected) device.gatt.disconnect();
    } catch {
      /* ignore */
    }
    this.notify({
      isConnecting: false,
      isConnected: false,
      battery: null,
      deviceName: null,
      error: null,
    });
  }
}

export const bluetoothBattery = new BluetoothBatteryService();
