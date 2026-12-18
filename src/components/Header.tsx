import React from 'react';
import { Bluetooth, Unplug, Usb } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { NAV_BY_ID, type TabId } from '../navigation';
import type { LinkKind } from '../services/transport';
import type { BluetoothBatteryState } from '../services/bluetoothBattery';

interface HeaderProps {
  activeTab: TabId;
  isConnected: boolean;
  isConnecting: boolean;
  detectedModel: string;
  linkKind: LinkKind | null;
  battery: number | null;
  batteryCharging: boolean;
  diagnosticsRecording: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  bluetooth: BluetoothBatteryState;
  onConnectBluetooth: () => void;
  onDisconnectBluetooth: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  isConnected,
  isConnecting,
  detectedModel,
  linkKind,
  battery,
  batteryCharging,
  diagnosticsRecording,
  onConnect,
  onDisconnect,
  bluetooth,
  onConnectBluetooth,
  onDisconnectBluetooth,
}) => {
  const page = NAV_BY_ID[activeTab];
  const linkLabel = linkKind === 'wireless' ? '2.4 GHz' : linkKind === 'wired' ? 'USB' : null;
  const hidBatteryLevel = battery !== null ? Math.max(0, Math.min(100, battery)) : null;
  const btBatteryLevel =
    bluetooth.isConnected && bluetooth.battery !== null
      ? Math.max(0, Math.min(100, bluetooth.battery))
      : null;
  const batteryLevel = hidBatteryLevel ?? btBatteryLevel;
  const batteryIsBluetooth = hidBatteryLevel === null && !batteryCharging && btBatteryLevel !== null;
  const anyConnected = isConnected || bluetooth.isConnected;

  return (
    <header className="topbar">
      <div>
        <h1>{page.title}</h1>
        <p className="page-sub">{page.subtitle}</p>
      </div>

      <div className="top-actions">
        <div
          className="status"
          title={
            isConnected
              ? detectedModel
              : bluetooth.isConnected
                ? bluetooth.deviceName || 'Bluetooth keyboard'
                : 'No keyboard connected'
          }
        >
          <div>
            <span
              className={`dot ${isConnecting ? 'rec' : anyConnected ? 'on' : ''}`}
              aria-hidden="true"
            />
            <span className="device-name">
              {isConnecting
                ? 'Connecting…'
                : isConnected
                  ? detectedModel
                  : bluetooth.isConnected
                    ? bluetooth.deviceName || 'Bluetooth'
                    : 'Not connected'}
            </span>
          </div>
          {isConnected && linkLabel && (
            <div className="mono" style={{ fontSize: '0.7rem' }}>
              {linkLabel}
            </div>
          )}
          {bluetooth.isConnected && (
            <div className="mono" style={{ fontSize: '0.7rem' }} title="Bluetooth (battery only)">
              Bluetooth
            </div>
          )}
          {batteryLevel !== null && !batteryCharging && (
            <div title={batteryIsBluetooth ? 'Bluetooth battery (read-only)' : 'Battery level'}>
              {batteryIsBluetooth && (
                <span className="mono" style={{ fontSize: '0.62rem' }}>
                  BT
                </span>
              )}
              <span className={`battery-cell ${batteryLevel <= 20 ? 'low' : batteryLevel <= 50 ? 'mid' : ''}`}>
                <i style={{ width: `${Math.max(6, batteryLevel)}%` }} />
              </span>
              {batteryLevel}%
            </div>
          )}
          {batteryCharging && (
            <div>
              <span className="battery-cell">
                <i style={{ width: '100%' }} />
              </span>
              Charging
            </div>
          )}
          {diagnosticsRecording && (
            <div>
              <span className="dot rec" aria-hidden="true" />
              Recording
            </div>
          )}
        </div>

        <ThemeToggle />

        {bluetooth.supported &&
          (bluetooth.isConnected ? (
            <button
              type="button"
              className="btn"
              onClick={onDisconnectBluetooth}
              title="Disconnect Bluetooth battery"
            >
              <Bluetooth size={15} strokeWidth={1.8} />
              <span className="connect-label">
                {btBatteryLevel !== null ? `BT ${btBatteryLevel}%` : 'Bluetooth'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="btn"
              onClick={onConnectBluetooth}
              disabled={bluetooth.isConnecting}
              title="Connect Bluetooth battery (read-only, no RGB or keyboard writes)"
            >
              <Bluetooth size={15} strokeWidth={1.8} />
              <span className="connect-label">
                {bluetooth.isConnecting ? 'Connecting…' : 'Bluetooth'}
              </span>
            </button>
          ))}

        {isConnected ? (
          <button type="button" className="btn" onClick={onDisconnect} title="Disconnect the keyboard">
            <Unplug size={15} strokeWidth={1.8} />
            <span className="connect-label">Disconnect</span>
          </button>
        ) : (
          <button
            type="button"
            className="btn primary"
            onClick={onConnect}
            disabled={isConnecting}
            title="Open the WebHID device picker"
          >
            <Usb size={15} strokeWidth={1.8} />
            <span className="connect-label">{isConnecting ? 'Connecting…' : 'Connect'}</span>
          </button>
        )}
      </div>
    </header>
  );
};
