import React, { useEffect, useState } from 'react';
import {
  inputManager,
  PHYSICAL_CODE_TO_MATRIX,
  type KeyHistoryItem,
  type DebugLogEntry,
} from '../services/inputManager';
import { formatComboLabel, type KeyRecord } from '../types/hid';
import { Terminal, Trash2, Zap } from 'lucide-react';

interface LiveInputWidgetProps {
  records: Map<number, KeyRecord>;
}

export const LiveInputWidget: React.FC<LiveInputWidgetProps> = ({ records }) => {
  const [pressedCodes, setPressedCodes] = useState<Set<string>>(new Set());
  const [history, setHistory] = useState<KeyHistoryItem[]>([]);
  const [debugLogs, setDebugLogs] = useState<DebugLogEntry[]>([]);
  const [showDebugger, setShowDebugger] = useState<boolean>(false);

  useEffect(() => {
    const unsubInput = inputManager.subscribe((_, codes) => {
      setPressedCodes(new Set(codes));
    });

    const unsubHistory = inputManager.subscribeHistory((items) => {
      setHistory(items);
    });

    const unsubDebug = inputManager.subscribeDebug((logs) => {
      setDebugLogs(logs);
    });

    return () => {
      unsubInput();
      unsubHistory();
      unsubDebug();
    };
  }, []);

  const formattedCombo = inputManager.getFormattedCombination(pressedCodes);

  // Derive mapped outputs for currently pressed physical keys
  const getMappedCombination = () => {
    if (pressedCodes.size === 0) return '';
    const items: string[] = [];

    pressedCodes.forEach((code) => {
      const physicalLabel = inputManager.getFormattedCombination(new Set([code]));
      const matrixIdx = PHYSICAL_CODE_TO_MATRIX[code];
      if (matrixIdx === undefined) {
        items.push(physicalLabel);
        return;
      }

      const record = records.get(matrixIdx);
      const isModified =
        record && record.bytes.some((byte, index) => byte !== record.originalBytes[index]);
      items.push(record && isModified ? formatComboLabel(record.bytes) : physicalLabel);
    });

    return items.join(' + ');
  };

  const mappedCombo = getMappedCombination();

  return (
    <div className="stack">
      <section className="card">
        <div className="row between">
          <div className="row tight">
            <span className="live-dot" aria-hidden="true" />
            <span className="eyebrow">Live input visualizer</span>
          </div>

          <button
            type="button"
            onClick={() => setShowDebugger(!showDebugger)}
            className="btn sm"
          >
            <Terminal size={14} strokeWidth={1.8} className="text-accent" />
            HID debugger
          </button>
        </div>

        <div className="live-stage">
          {formattedCombo ? (
            <div className="stack tight">
              <div className="live-combo">{formattedCombo}</div>

              {mappedCombo && mappedCombo !== formattedCombo && (
                <div className="live-mapped text-warning">
                  <span>Physical {formattedCombo}</span>
                  <span>→</span>
                  <span className="strong text-accent">Mapped {mappedCombo}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="muted body-xs mono">Press any key on physical AULA F75 keyboard…</div>
          )}
        </div>

        <div className="row between divider-top">
          <div className="row tight">
            <span className="micro mono muted">Recent keys:</span>
            {history.length === 0 ? (
              <span className="muted micro">No keypress history yet</span>
            ) : (
              history.map((item) => (
                <span key={item.id} className="badge">
                  {item.combination}
                </span>
              ))
            )}
          </div>

          {history.length > 0 && (
            <button
              type="button"
              onClick={() => inputManager.clearHistory()}
              className="btn sm"
            >
              <Trash2 size={14} strokeWidth={1.8} />
              Clear
            </button>
          )}
        </div>
      </section>

      {showDebugger && (
        <section className="card">
          <div className="row between">
            <span className="row tight body-sm strong">
              <Zap size={16} strokeWidth={1.8} className="text-accent" />
              HID Input Packet Debugger (DOM / WebHID)
            </span>
            <span className="badge">Read-only observer</span>
          </div>

          <div className="terminal input-debug-box">
            {debugLogs.length === 0 ? (
              <div className="muted body-xs">No input packets captured…</div>
            ) : (
              debugLogs.map((log, i) => (
                <div key={i} className="live-debug-line mono">
                  <span className="muted">{log.timestamp}</span>
                  <span className={log.source === 'DOM' ? 'text-accent' : 'text-success'}>
                    [{log.source}]
                  </span>
                  <span className="strong">{log.code}</span>
                  <span className="muted">key: &quot;{log.key}&quot;</span>
                  <span className="text-warning">
                    {log.matrixIdx !== null && log.matrixIdx !== undefined
                      ? `Matrix #${log.matrixIdx}`
                      : ''}
                  </span>
                  {log.rawHex && <span className="muted">{log.rawHex}</span>}
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
};
