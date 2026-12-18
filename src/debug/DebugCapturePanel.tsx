import React, { useEffect, useState } from 'react';
import {
  Bug,
  Download,
  Radio,
  ShieldCheck,
  Square,
  Trash2,
} from 'lucide-react';
import { webhid } from '../services/webhid';
import type { LinkKind } from '../services/transport';
import {
  clearDebugLog,
  debugLog,
  downloadDebugLog,
  isDebugRecording,
  startDebugRecording,
  stopDebugRecording,
  subscribeDebugLog,
  subscribeDebugRecording,
  type DebugEntry,
} from './debugLog';

interface DebugCapturePanelProps {
  isConnected: boolean;
  linkKind: LinkKind | null;
}

type StatusTone = 'success' | 'error' | 'info';

interface CaptureStatus {
  text: string;
  tone: StatusTone;
}

export const DebugCapturePanel: React.FC<DebugCapturePanelProps> = ({
  isConnected,
  linkKind,
}) => {
  const [entries, setEntries] = useState<DebugEntry[]>([]);
  const [recording, setRecording] = useState(isDebugRecording());
  const [status, setStatus] = useState<CaptureStatus | null>(null);
  const wired = isConnected && linkKind === 'wired';

  useEffect(() => subscribeDebugLog(setEntries), []);
  useEffect(() => subscribeDebugRecording(setRecording), []);

  useEffect(() => {
    if (!wired && recording) {
      stopDebugRecording();
      setStatus({
        text: 'Capture stopped because the wired connection was lost.',
        tone: 'error',
      });
    }
  }, [wired, recording]);

  const handleStart = () => {
    startDebugRecording();
    setRecording(true);
    setStatus({
      text: 'Capture started. Reproduce the issue, then click Download JSON to save the log.',
      tone: 'info',
    });
    debugLog('session', 'capture-context', { isConnected, linkKind });
    // Pull a fresh matrix, battery and knob state into the log.
    void webhid.readMatrixData();
    void webhid.refreshBattery();
    void webhid.refreshDeviceSettings();
  };

  const handleStop = () => {
    stopDebugRecording();
    setRecording(false);
    setStatus({
      text: 'Capture stopped. You can still download or clear the collected log.',
      tone: 'success',
    });
  };

  const handleDownload = () => {
    if (entries.length === 0) {
      setStatus({ text: 'There are no log entries to download yet.', tone: 'error' });
      return;
    }
    downloadDebugLog();
    setStatus({
      text: 'Diagnostics JSON downloaded. Attach it to your issue or ticket.',
      tone: 'success',
    });
  };

  const handleClear = () => {
    clearDebugLog();
    setStatus({ text: 'Diagnostics log cleared.', tone: 'info' });
  };

  const recentEntries = entries.slice(-150).reverse();

  return (
    <section className="card">
      <div className="panel-head">
        <div className="stack tight">
          <div className="row tight">
            <Bug size={16} strokeWidth={1.8} className="text-accent" />
            <h3 className="card-title">Diagnostics capture</h3>
            <span className="badge accent">Local only</span>
          </div>
          <p className="muted body-sm">
            Record HID traffic, keycodes, matrix reads, battery status and device settings while you
            reproduce a problem. Nothing is uploaded: the log stays in this browser tab until you
            download it and attach it to a ticket.
          </p>
        </div>

        <div className="row">
          <button
            type="button"
            onClick={recording ? handleStop : handleStart}
            disabled={!wired}
            className={`btn sm ${recording ? 'danger' : 'primary'}`}
          >
            {recording ? (
              <Square size={14} strokeWidth={1.8} />
            ) : (
              <Radio size={14} strokeWidth={1.8} />
            )}
            {recording ? 'Stop capture' : 'Start capture'}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={entries.length === 0}
            className="btn sm"
          >
            <Download size={14} strokeWidth={1.8} />
            Download JSON
          </button>

          <button
            type="button"
            onClick={handleClear}
            disabled={entries.length === 0}
            className="btn sm danger"
          >
            <Trash2 size={14} strokeWidth={1.8} />
            Clear
          </button>
        </div>
      </div>

      {!wired && (
        <div className="notice">
          <ShieldCheck size={16} strokeWidth={1.8} />
          <span>
            Diagnostics capture is available over the <strong className="strong">wired USB</strong>{' '}
            connection. Connect the keyboard with the USB cable to enable recording.
          </span>
        </div>
      )}

      {status && (
        <div
          className={`notice ${
            status.tone === 'success' ? 'success' : status.tone === 'error' ? 'error' : 'info'
          }`}
        >
          {status.text}
        </div>
      )}

      <div className="row between mono micro muted">
        <span>
          {entries.length} entr{entries.length === 1 ? 'y' : 'ies'} ·{' '}
          {recording ? 'recording' : 'idle'}
        </span>
        <span>May include raw HID bytes and keycodes. Review before sharing.</span>
      </div>

      <div className="terminal debug-box">
        {recentEntries.length === 0 ? (
          <div className="terminal-empty">
            <Bug size={24} strokeWidth={1.5} />
            <p className="body-xs strong">No diagnostics captured yet</p>
            <p className="micro">
              Connect over USB, click <span className="strong">Start capture</span>, reproduce the
              issue, then download the JSON file.
            </p>
          </div>
        ) : (
          recentEntries.map((entry, index) => {
            const dataText = entry.data === undefined ? '' : JSON.stringify(entry.data);
            const shortData = dataText.length > 320 ? `${dataText.slice(0, 320)}…` : dataText;
            return (
              <div key={`${entry.t}-${index}`} className="log-line">
                <span className="log-index">{entry.t.slice(11, 23)}</span>
                <span className="text-accent debug-col-cat">
                  {entry.cat}
                </span>
                <span className="strong debug-col-msg">
                  {entry.msg}
                </span>
                {shortData && <span className="muted">{shortData}</span>}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
