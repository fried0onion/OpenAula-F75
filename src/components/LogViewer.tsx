import React, { useRef, useEffect, useState } from 'react';
import { Terminal, Trash2, Copy, Check, Activity } from 'lucide-react';

interface LogViewerProps {
  logs: string[];
  onClear: () => void;
}

export const LogViewer: React.FC<LogViewerProps> = ({ logs, onClear }) => {
  const logContainerRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  // Auto-scroll to bottom when new log entries arrive
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  const handleCopy = () => {
    if (logs.length === 0) return;
    navigator.clipboard.writeText(logs.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="card">
      <div className="panel-head">
        <div className="stack tight">
          <div className="row tight">
            <span className="eyebrow text-success">Real-time telemetry</span>
            <span className="badge success">
              <span className="live-dot" aria-hidden="true" />
              Live stream
            </span>
          </div>
          <h3 className="card-title row tight">
            <Terminal size={16} strokeWidth={1.8} className="text-success" />
            Diagnostics &amp; WebHID packet log
          </h3>
          <p className="muted body-sm">
            Real-time monitoring of raw WebHID packets, key remapping payloads, and matrix state
            operations.
          </p>
        </div>

        <div className="row">
          <button
            type="button"
            onClick={handleCopy}
            disabled={logs.length === 0}
            className="btn sm"
            title="Copy logs to clipboard"
          >
            {copied ? (
              <>
                <Check size={14} strokeWidth={1.8} className="text-success" />
                <span className="text-success">Copied</span>
              </>
            ) : (
              <>
                <Copy size={14} strokeWidth={1.8} />
                Copy logs
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClear}
            disabled={logs.length === 0}
            className="btn sm danger"
            title="Clear all recorded logs"
          >
            <Trash2 size={14} strokeWidth={1.8} />
            Clear logs
          </button>
        </div>
      </div>

      <div ref={logContainerRef} className="terminal log-box">
        {logs.length === 0 ? (
          <div className="terminal-empty">
            <Activity size={28} strokeWidth={1.5} />
            <p className="body-xs strong">No telemetry packets recorded yet</p>
            <p className="micro">
              Actions taken across the app (remapping, connecting, or reading dumps) will output
              real-time event packet logs here.
            </p>
          </div>
        ) : (
          logs.map((log, i) => {
            const isError = log.includes('ERROR') || log.includes('Failed') || log.includes('❌');
            const isSuccess =
              log.includes('SUCCESS') ||
              log.includes('VERIFIED') ||
              log.includes('RESTORED') ||
              log.includes('✓');
            const isTx =
              log.includes('TX') ||
              log.includes('Writing') ||
              log.includes('Write') ||
              log.includes('Sent');

            return (
              <div
                key={i}
                className={`log-line ${isError ? 'error' : isSuccess ? 'success' : isTx ? 'tx' : ''}`}
              >
                <span className="log-index">{(i + 1).toString().padStart(3, '0')}</span>
                <span className="log-text">{log}</span>
              </div>
            );
          })
        )}
      </div>

      <div className="row between mono micro muted">
        <span>
          Total log entries: <strong className="strong">{logs.length}</strong>
        </span>
        <span>AULA F75 WebHID Driver Telemetry v1.0</span>
      </div>
    </section>
  );
};
