import React from 'react';
import { Battery, BatteryCharging, Bluetooth, Cpu, Usb, Wifi } from 'lucide-react';
import { KeyboardCanvas } from '../components/KeyboardCanvas';
import { LiveInputWidget } from '../components/LiveInputWidget';
import type { KeyRecord } from '../types/hid';
import type { LinkKind } from '../services/transport';
import type { BluetoothBatteryState } from '../services/bluetoothBattery';

interface OverviewPageProps {
  isConnected: boolean;
  isConnecting: boolean;
  modifiedCount: number;
  detectedModel: string;
  vendorId: string;
  productId: string;
  linkKind: LinkKind | null;
  battery: number | null;
  batteryCharging: boolean;
  selectedMatrixIdx: number | null;
  records: Map<number, KeyRecord>;
  onSelectKey: (matrixIdx: number) => void;
  onConnect: () => void;
  bluetoothState: BluetoothBatteryState;
  onConnectBluetooth: () => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  isConnected,
  isConnecting,
  modifiedCount,
  detectedModel,
  vendorId,
  productId,
  linkKind,
  battery,
  batteryCharging,
  selectedMatrixIdx,
  records,
  onSelectKey,
  onConnect,
  bluetoothState,
  onConnectBluetooth,
}) => {
  const hidBatteryLevel = battery !== null ? Math.max(0, Math.min(100, battery)) : null;
  const btBatteryLevel =
    bluetoothState.isConnected && bluetoothState.battery !== null
      ? Math.max(0, Math.min(100, bluetoothState.battery))
      : null;
  const batteryLevel = hidBatteryLevel ?? btBatteryLevel;
  const bluetoothOnly = !isConnected && bluetoothState.isConnected;

  return (
    <div className="stack">
      {!isConnected && !bluetoothState.isConnected && (
        <section className="welcome">
          <div>
            <h2>Connect your AULA F75</h2>
            <p>
              Plug in the USB cable or the 2.4 GHz receiver, then pick the keyboard in the browser
              dialog. For Bluetooth, use the read-only battery reader — it never sends configuration
              or RGB writes.
            </p>
          </div>
          <div className="row">
            <button type="button" className="btn primary" onClick={onConnect} disabled={isConnecting}>
              <Usb size={15} strokeWidth={1.8} />
              {isConnecting ? 'Opening picker…' : 'Connect keyboard'}
            </button>
            {bluetoothState.supported && (
              <button
                type="button"
                className="btn"
                onClick={onConnectBluetooth}
                disabled={bluetoothState.isConnecting}
                title="Read battery over Bluetooth (read-only)"
              >
                <Bluetooth size={15} strokeWidth={1.8} />
                {bluetoothState.isConnecting ? 'Opening chooser…' : 'Bluetooth battery'}
              </button>
            )}
          </div>
        </section>
      )}

      <section className="stage">
        <KeyboardCanvas
          selectedMatrixIdx={selectedMatrixIdx}
          onSelectKey={onSelectKey}
          records={records}
        />
        <div className="stage-hint">
          AULA F75 · click a key to inspect it · {modifiedCount} remapped
        </div>
      </section>

      <div className="cards three">
        <div className="card">
          <div className="card-head">
            <h3>Keyboard</h3>
            <Cpu size={16} strokeWidth={1.8} className="muted" />
          </div>
          <div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{detectedModel}</div>
            <div className="muted" style={{ fontSize: '0.8rem' }}>
              75% ANSI · 80 keycaps + rotary knob
            </div>
          </div>
          <div className="mono faint" style={{ fontSize: '0.72rem' }}>
            VID {vendorId} · PID {productId}
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h3>Battery</h3>
            {batteryCharging ? (
              <BatteryCharging size={16} strokeWidth={1.8} style={{ color: 'var(--color-success)' }} />
            ) : (
              <Battery size={16} strokeWidth={1.8} className="muted" />
            )}
          </div>
          <div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>
              {batteryCharging ? 'Charging' : batteryLevel !== null ? `${batteryLevel}%` : '—'}
            </div>
            {batteryLevel !== null && !batteryCharging && (
              <div
                style={{
                  height: 6,
                  borderRadius: 99,
                  background: 'var(--color-chip)',
                  overflow: 'hidden',
                  marginTop: '0.5rem',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${batteryLevel}%`,
                    background:
                      batteryLevel > 50
                        ? 'var(--color-success)'
                        : batteryLevel > 20
                          ? 'var(--color-warning)'
                          : 'var(--color-danger)',
                  }}
                />
              </div>
            )}
          </div>
          <div className="muted" style={{ fontSize: '0.76rem' }}>
            {batteryCharging
              ? linkKind === 'wired'
                ? 'USB power. Percentage is not reported in wired mode.'
                : 'Cable connected. Percentage is not reported while charging.'
              : hidBatteryLevel !== null
                ? 'Wireless battery level.'
                : btBatteryLevel !== null
                  ? 'Bluetooth battery level (read-only).'
                  : bluetoothState.isConnected
                    ? 'Waiting for a Bluetooth battery notification…'
                    : isConnected
                      ? 'Battery level unavailable on this link.'
                      : 'Connect over 2.4 GHz or Bluetooth to read the battery.'}
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h3>Connection</h3>
            {linkKind === 'wireless' ? (
              <Wifi size={16} strokeWidth={1.8} className="muted" />
            ) : bluetoothOnly ? (
              <Bluetooth size={16} strokeWidth={1.8} className="muted" />
            ) : (
              <Usb size={16} strokeWidth={1.8} className="muted" />
            )}
          </div>
          <div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>
              {isConnected
                ? linkKind === 'wireless'
                  ? '2.4 GHz receiver'
                  : 'Wired USB'
                : bluetoothOnly
                  ? 'Bluetooth (battery only)'
                  : 'Disconnected'}
            </div>
            <div className="muted" style={{ fontSize: '0.8rem' }}>
              {isConnected
                ? 'Hardware effects, remap and backup are available. Streaming stays wired-only.'
                : bluetoothOnly
                  ? 'Battery reader connected. Configuration and RGB remain WebHID-only.'
                  : 'WebHID is not attached yet.'}
            </div>
          </div>
          <div className="mono faint" style={{ fontSize: '0.72rem' }}>
            {isConnected
              ? `${modifiedCount} remapped this session`
              : bluetoothOnly
                ? btBatteryLevel !== null
                  ? `Bluetooth battery ${btBatteryLevel}%`
                  : 'Bluetooth battery pending'
                : 'no device open'}
          </div>
        </div>
      </div>

      <LiveInputWidget records={records} />
    </div>
  );
};
