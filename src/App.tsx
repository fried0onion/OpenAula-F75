import { useEffect, useState } from 'react';
import { Sidebar, MobileNav } from './components/Sidebar';
import { Header } from './components/Header';
import { SiteFooter } from './components/SiteFooter';
import { BackupPanel } from './components/BackupPanel';
import { LogViewer } from './components/LogViewer';
import { FnWinRepairWidget } from './components/FnWinRepairWidget';
import { ShortcutsPanel } from './components/ShortcutsPanel';
import { OverviewPage } from './pages/OverviewPage';
import { LightingPage } from './pages/LightingPage';
import { PerKeyPage } from './pages/PerKeyPage';
import { MacrosPage } from './pages/MacrosPage';
import { RemapPage } from './pages/RemapPage';
import { MusicPage } from './pages/MusicPage';
import { SettingsPage } from './pages/SettingsPage';
import { isTabId, NAV_ITEMS, type TabId } from './navigation';
import { webhid, PRISTINE_STAGE5_MATRIX, type WebHIDState } from './services/webhid';
import { encodeKeyRecordBytes, parseKeyRecordUsage, type KeyRecord } from './types/hid';
import { inputManager } from './services/inputManager';
import { rgbService } from './services/rgbService';
import {
  bluetoothBattery,
  type BluetoothBatteryState,
} from './services/bluetoothBattery';
import { DebugCapturePanel } from './debug/DebugCapturePanel';
import { stopDebugRecording, subscribeDebugRecording } from './debug/debugLog';

const isRecordModified = (record: KeyRecord): boolean =>
  record.bytes.some((byte, index) => byte !== record.originalBytes[index]);

const countModifiedRecords = (records: Map<number, KeyRecord>): number => {
  let count = 0;
  records.forEach((record) => {
    if (isRecordModified(record)) count++;
  });
  return count;
};

const readTabFromHash = (): TabId => {
  const hash = typeof window !== 'undefined' ? window.location.hash.replace(/^#/, '') : '';
  return isTabId(hash) ? hash : 'overview';
};

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>(readTabFromHash);
  const [selectedMatrixIdx, setSelectedMatrixIdx] = useState<number | null>(9);
  const [selectedLayer, setSelectedLayer] = useState<0 | 1>(0);

  const [hidState, setHidState] = useState<WebHIDState>({
    isConnected: false,
    isConnecting: false,
    deviceName: 'AULA F75',
    detectedModel: 'AULA F75',
    vendorId: '0x258A',
    productId: '0x010C',
    linkKind: null,
    battery: null,
    batteryCharging: false,
    knobMode: 0,
    winLocked: false,
    sleepTimerUnits: 0,
    matrixData: new Uint8Array([...PRISTINE_STAGE5_MATRIX[0], ...PRISTINE_STAGE5_MATRIX[1]]),
    table1Available: false,
    records: new Map<number, KeyRecord>(),
    modifiedCount: 0,
    fnRecords: new Map<number, KeyRecord>(),
    fnModifiedCount: 0,
    logs: ['[Init] AULA F75 WebHID Configurator ready.'],
  });

  const [diagnosticsRecording, setDiagnosticsRecording] = useState(false);
  const [bluetoothState, setBluetoothState] = useState<BluetoothBatteryState>(() =>
    bluetoothBattery.getState(),
  );

  useEffect(() => subscribeDebugRecording(setDiagnosticsRecording), []);
  useEffect(() => bluetoothBattery.subscribe(setBluetoothState), []);

  const selectTab = (tab: TabId) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const next = tab === 'overview' ? window.location.pathname : `#${tab}`;
      window.history.replaceState(null, '', next);
    }
  };

  useEffect(() => {
    const onHashChange = () => setActiveTab(readTabFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Number keys switch sections, matching the compact desktop app pattern.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === '0') {
        selectTab(NAV_ITEMS[9].id);
        return;
      }
      const index = Number(event.key) - 1;
      if (index >= 0 && index < 9) selectTab(NAV_ITEMS[index].id);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (hidState.linkKind !== 'wireless' || !hidState.table1Available) {
      setSelectedLayer(0);
    }
  }, [hidState.linkKind, hidState.table1Available]);

  // Initialize base and Fn-layer records from the pristine matrix initially.
  useEffect(() => {
    const buildRecords = (table: number[]) => {
      const records = new Map<number, KeyRecord>();
      for (let idx = 0; idx < 128; idx++) {
        const offset = idx * 4;
        const bytes: [number, number, number, number] = [
          table[offset],
          table[offset + 1],
          table[offset + 2],
          table[offset + 3],
        ];
        const parsedUsage = parseKeyRecordUsage(bytes);
        records.set(idx, {
          matrixIdx: idx,
          hidUsage: parsedUsage,
          originalUsage: parsedUsage,
          bytes,
          originalBytes: bytes,
        });
      }
      return records;
    };

    setHidState((prev) => ({
      ...prev,
      records: buildRecords(PRISTINE_STAGE5_MATRIX[0]),
      fnRecords: buildRecords(PRISTINE_STAGE5_MATRIX[1]),
      modifiedCount: 0,
      fnModifiedCount: 0,
    }));
  }, []);

  useEffect(() => {
    const unsubscribe = webhid.subscribe((update) => {
      setHidState((prev) => ({ ...prev, ...update }));

      if (update.isConnected === false) {
        inputManager.detachWebHIDDevice();
        stopDebugRecording();
      }
      if (update.linkKind && update.linkKind !== 'wired') {
        stopDebugRecording();
      }
    });
    return unsubscribe;
  }, []);

  const handleDisconnect = async () => {
    await webhid.disconnect();
    inputManager.detachWebHIDDevice();
  };

  const handleConnectBluetooth = () => {
    void bluetoothBattery.connect();
  };

  const handleDisconnectBluetooth = async () => {
    await bluetoothBattery.disconnect();
  };

  const handleConnect = async () => {
    const success = await webhid.connect();
    const device = webhid.getDevice();
    if (success && device) {
      // HID telemetry is only meaningful on the wired control interface; the
      // receiver's input reports are protocol acks and would flood the log.
      if (webhid.linkKind === 'wired') {
        inputManager.attachWebHIDDevice(device);
      }
      // Lighting goes through the shared transport, so both links attach.
      rgbService.attachDevice(device);
      if (webhid.linkKind === 'wireless') {
        webhid.log(
          '[RGB] 2.4 GHz lighting enabled: hardware effects and static per-key colors; streaming stays wired-only.',
        );
      }
    }
  };

  const recordsForLayer = selectedLayer === 1 ? hidState.fnRecords : hidState.records;
  const layerLabel = selectedLayer === 1 ? 'Fn layer' : 'base layer';

  const updateRecordLocally = (
    layer: 0 | 1,
    matrixIdx: number,
    rawBytes: [number, number, number, number],
  ) => {
    setHidState((prev) => {
      const source = layer === 1 ? prev.fnRecords : prev.records;
      const newRecords = new Map(source);
      const existing = newRecords.get(matrixIdx);
      if (existing) {
        newRecords.set(matrixIdx, {
          ...existing,
          bytes: rawBytes,
          hidUsage: parseKeyRecordUsage(rawBytes),
        });
      }
      const modifiedCount = countModifiedRecords(newRecords);
      return layer === 1
        ? { ...prev, fnRecords: newRecords, fnModifiedCount: modifiedCount }
        : { ...prev, records: newRecords, modifiedCount };
    });
  };

  const handleApplyRemap = async (matrixIdx: number, newUsage: number) => {
    const success = await webhid.writeKeyRemap(matrixIdx, newUsage, selectedLayer);
    if (success) {
      updateRecordLocally(selectedLayer, matrixIdx, encodeKeyRecordBytes(newUsage));
    }
  };

  const handleApplyComboRemap = async (
    matrixIdx: number,
    rawBytes: [number, number, number, number],
  ) => {
    const success = await webhid.writeKeyRemapRaw(matrixIdx, rawBytes, selectedLayer);
    if (success) {
      updateRecordLocally(selectedLayer, matrixIdx, rawBytes);
    }
  };

  const handleSwapWinAlt = async () => {
    const currentWin = hidState.records.get(11)?.hidUsage || 0xe3;
    const currentAlt = hidState.records.get(17)?.hidUsage || 0xe2;

    if (await webhid.writeKeyRemap(11, currentAlt, 0)) {
      updateRecordLocally(0, 11, encodeKeyRecordBytes(currentAlt));
    }
    if (await webhid.writeKeyRemap(17, currentWin, 0)) {
      updateRecordLocally(0, 17, encodeKeyRecordBytes(currentWin));
    }
    webhid.log('Swapped Windows (Matrix 11) and Left Alt (Matrix 17)');
  };

  const handleResetKey = async (matrixIdx: number) => {
    const rec = recordsForLayer.get(matrixIdx);
    if (rec) {
      await handleApplyComboRemap(matrixIdx, rec.originalBytes);
    }
  };

  const handleResetAll = async () => {
    if (!confirm(`Reset all ${layerLabel} keys to the session baseline?`)) return;

    const tableLength = selectedLayer === 1 ? 504 : 512;
    const table = new Uint8Array(tableLength);
    for (const [idx, rec] of recordsForLayer.entries()) {
      const offset = idx * 4;
      if (offset + 4 <= tableLength) {
        table.set(rec.originalBytes, offset);
      }
    }

    if (!hidState.isConnected) {
      setHidState((prev) => {
        const source = selectedLayer === 1 ? prev.fnRecords : prev.records;
        const records = new Map<number, KeyRecord>();
        source.forEach((record, idx) => {
          records.set(idx, {
            ...record,
            bytes: record.originalBytes,
            hidUsage: record.originalUsage,
          });
        });
        return selectedLayer === 1
          ? { ...prev, fnRecords: records, fnModifiedCount: 0 }
          : { ...prev, records, modifiedCount: 0 };
      });
      webhid.log(`[Offline Mode] Reset all ${layerLabel} keys to the session baseline.`);
      return;
    }

    const ok = await webhid.writeTableVerified(selectedLayer, table);
    if (!ok) {
      webhid.log('Reset all failed. Check the Diagnostics log for details.');
    }
  };

  const webHidSupported = typeof navigator !== 'undefined' && 'hid' in navigator;

  return (
    <div className="app">
      <Sidebar activeTab={activeTab} setActiveTab={selectTab} />

      <div className="main">
        <div className="main-inner">
          <Header
            activeTab={activeTab}
            isConnected={hidState.isConnected}
            isConnecting={hidState.isConnecting}
            detectedModel={hidState.detectedModel}
            linkKind={hidState.linkKind}
            battery={hidState.battery}
            batteryCharging={hidState.batteryCharging}
            diagnosticsRecording={diagnosticsRecording}
            onConnect={handleConnect}
            onDisconnect={handleDisconnect}
            bluetooth={bluetoothState}
            onConnectBluetooth={handleConnectBluetooth}
            onDisconnectBluetooth={handleDisconnectBluetooth}
          />

          {bluetoothState.error && (
            <div
              className="welcome"
              style={{ marginBottom: '1rem', borderLeftColor: 'var(--color-danger)' }}
            >
              <div>
                <h2>Bluetooth battery</h2>
                <p>{bluetoothState.error}</p>
              </div>
              <button
                type="button"
                className="btn sm"
                onClick={() => bluetoothBattery.clearError()}
              >
                Dismiss
              </button>
            </div>
          )}

          {!webHidSupported && (
            <div
              className="welcome"
              style={{ marginBottom: '1rem', borderLeftColor: 'var(--color-danger)' }}
            >
              <div>
                <h2>WebHID is not available in this browser</h2>
                <p>
                  Use Google Chrome, Microsoft Edge or Brave over HTTPS or{' '}
                  <span className="mono">localhost</span>. Firefox and Safari do not support WebHID.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'overview' && (
            <OverviewPage
              isConnected={hidState.isConnected}
              isConnecting={hidState.isConnecting}
              modifiedCount={hidState.modifiedCount}
              detectedModel={hidState.detectedModel}
              vendorId={hidState.vendorId}
              productId={hidState.productId}
              linkKind={hidState.linkKind}
              battery={hidState.battery}
              batteryCharging={hidState.batteryCharging}
              selectedMatrixIdx={selectedMatrixIdx}
              records={recordsForLayer}
              onSelectKey={setSelectedMatrixIdx}
              onConnect={handleConnect}
              bluetoothState={bluetoothState}
              onConnectBluetooth={handleConnectBluetooth}
            />
          )}

          {activeTab === 'lighting' && (
            <LightingPage isConnected={hidState.isConnected} linkKind={hidState.linkKind} />
          )}

          {activeTab === 'perKey' && <PerKeyPage linkKind={hidState.linkKind} />}

          {activeTab === 'macros' && <MacrosPage />}

          {activeTab === 'remap' && (
            <RemapPage
              selectedMatrixIdx={selectedMatrixIdx}
              records={recordsForLayer}
              layer={selectedLayer}
              canEditFnLayer={
                hidState.linkKind === 'wireless' && hidState.table1Available
              }
              onSelectKey={setSelectedMatrixIdx}
              onSelectLayer={setSelectedLayer}
              onApplyRemap={handleApplyRemap}
              onApplyComboRemap={handleApplyComboRemap}
              onSwapWinAlt={handleSwapWinAlt}
              onResetKey={handleResetKey}
              onResetAll={handleResetAll}
            />
          )}

          {activeTab === 'music' && (
            <MusicPage isConnected={hidState.isConnected} linkKind={hidState.linkKind} />
          )}

          {activeTab === 'shortcuts' && <ShortcutsPanel />}

          {activeTab === 'backup' && (
            <div className="stack">
              <FnWinRepairWidget onRefresh={() => void webhid.readMatrixData()} />
              <BackupPanel
                matrixData={hidState.matrixData}
                vendorId={hidState.vendorId}
                productId={hidState.productId}
                onRefresh={() => void webhid.readMatrixData()}
              />
            </div>
          )}

          {activeTab === 'diagnostics' && (
            <div className="stack">
              <LogViewer
                logs={hidState.logs}
                onClear={() => setHidState((prev) => ({ ...prev, logs: [] }))}
              />
              <DebugCapturePanel
                isConnected={hidState.isConnected}
                linkKind={hidState.linkKind}
              />
            </div>
          )}

          {activeTab === 'settings' && (
            <SettingsPage
              isConnected={hidState.isConnected}
              detectedModel={hidState.detectedModel}
              vendorId={hidState.vendorId}
              productId={hidState.productId}
              linkKind={hidState.linkKind}
              knobMode={hidState.knobMode}
              winLocked={hidState.winLocked}
              sleepTimerUnits={hidState.sleepTimerUnits}
              onSetKnobMode={(mode) => void webhid.setKnobMode(mode)}
              onSetWindowsKeyLock={(locked) => void webhid.setWindowsKeyLock(locked)}
              onSetSleepTimer={(seconds) => void webhid.setSleepTimer(seconds)}
              onRefreshSettings={() => void webhid.refreshDeviceSettings()}
            />
          )}

          <SiteFooter />
        </div>
      </div>

      <MobileNav activeTab={activeTab} setActiveTab={selectTab} />
    </div>
  );
}

export default App;
