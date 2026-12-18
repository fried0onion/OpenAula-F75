import React, { useState } from 'react';
import { webhid, type DiffEntry } from '../services/webhid';

interface BackupPanelProps {
  matrixData: Uint8Array | null;
  vendorId: string;
  productId: string;
  onRefresh: () => void;
}

export const BackupPanel: React.FC<BackupPanelProps> = ({ matrixData, vendorId, productId, onRefresh }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [backupStatus, setBackupStatus] = useState<{ text: string; tone: 'success' | 'error' | 'info' } | null>(null);
  
  // OS Mode Diff Inspector states
  const [captureA, setCaptureA] = useState<{ name: string; data: Uint8Array; bytes: number } | null>(null);
  const [captureB, setCaptureB] = useState<{ name: string; data: Uint8Array; bytes: number } | null>(null);
  const [diffResults, setDiffResults] = useState<DiffEntry[] | null>(null);
  const [diffScope, setDiffScope] = useState<number>(1024);

  const inferCaptureBytes = (obj: any): number => {
    if (typeof obj.matrixBytes === 'number') {
      return Math.min(1024, Math.max(0, obj.matrixBytes));
    }
    if (obj.table1Included === false) return 512;
    // Older backups have no scope metadata. Treat an all-zero upper half as
    // Table 0-only data, otherwise assume both tables were captured.
    return obj.matrix1024.slice(512).some((byte: number) => byte !== 0) ? 1024 : 512;
  };

  // 1. Capture Factory Windows Baseline JSON
  const handleCaptureFactoryWindows = async () => {
    let currentData = matrixData;
    if (webhid) {
      const readResult = await webhid.readMatrixData();
      if (readResult) currentData = readResult;
    }

    if (!currentData) {
      alert('Connect keyboard via WebHID to capture current matrix!');
      return;
    }

    const matrixBytes = webhid.hasTable1 ? 1024 : 512;
    const checksum = webhid.calculateChecksum(currentData.slice(0, matrixBytes));
    const backupObj = {
      label: 'KNOWN_GOOD_FACTORY_WINDOWS',
      format: 'aula-f75-webhid-backup-v1',
      created: new Date().toISOString(),
      device: { vid: vendorId, pid: productId },
      osMode: 'Windows',
      matrixBytes,
      table1Included: matrixBytes === 1024,
      matrix1024: Array.from(currentData),
      checksum: checksum,
    };

    const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KNOWN_GOOD_FACTORY_WINDOWS-${Date.now()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setBackupStatus({
      text: `Saved KNOWN_GOOD_FACTORY_WINDOWS baseline (${matrixBytes} bytes, Checksum: ${checksum})`,
      tone: 'success',
    });
  };

  // 2. Surgical Fn Recovery (Modifies ONLY Fn record 53 = [13, 0, 0, 0])
  const handleSurgicalFnRecovery = async () => {
    if (confirm('Surgically restore ONLY Fn record (matrix 53 = 13 00 00 00)? This preserves current OS mode and configuration untouched.')) {
      const success = await webhid.surgicalFnRecovery();
      if (success) {
        setBackupStatus({
          text: 'Surgical Fn recovery complete: Fn key restored while keeping OS mode untouched.',
          tone: 'success',
        });
        onRefresh();
      }
    }
  };

  // 3. Multi-Level Restore File Change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  // 4. Restore Full Raw Dump (Advanced / Dangerous)
  const handleRestoreFullRaw = async () => {
    if (!selectedFile) return;
    if (!confirm('⛔ WARNING: Restoring full 1024-byte raw configuration may overwrite OS mode or secondary tables. Proceed?')) return;

    try {
      const text = await selectedFile.text();
      const obj = JSON.parse(text);
      if (!Array.isArray(obj.matrix1024) || obj.matrix1024.length !== 1024) {
        throw new Error('Invalid AULA F75 backup JSON file format');
      }
      if (
        !obj.matrix1024.every(
          (value: unknown) =>
            typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 255,
        )
      ) {
        throw new Error('Backup contains invalid byte values');
      }

      const matrix = new Uint8Array(obj.matrix1024);
      const hasTable1Data = matrix.slice(512).some((byte) => byte !== 0);

      if (webhid.linkKind === 'wired' && hasTable1Data) {
        const proceed = confirm(
          'This backup contains Table 1 data, but the wired USB interface only exposes Table 0. Only the first 512 bytes will be restored. Continue?',
        );
        if (!proceed) return;
      }

      setBackupStatus({
        text: `Restoring raw 1024-byte dump from ${selectedFile.name}...`,
        tone: 'info',
      });
      webhid.log(`Restoring full raw configuration: ${selectedFile.name}`);
      const restored = await webhid.writeMatrixData(matrix);
      if (!restored) {
        setBackupStatus({
          text: 'Restore failed. Check the Diagnostics log for details.',
          tone: 'error',
        });
        return;
      }

      setBackupStatus({
        text:
          webhid.linkKind === 'wired'
            ? `Table 0 restored from ${selectedFile.name}. Table 1 is not writable over USB.`
            : `Full 1024-byte dump restored from ${selectedFile.name}.`,
        tone: 'success',
      });
    } catch (err: any) {
      setBackupStatus({ text: `Restore error: ${err.message}`, tone: 'error' });
    }
  };

  // 5. Capture State for OS-Mode Diff Tool (A = Windows, B = Mac)
  const handleSetCaptureA = async () => {
    let currentData = matrixData;
    const readResult = await webhid.readMatrixData();
    if (readResult) currentData = readResult;

    if (!currentData) {
      alert('Connect keyboard to capture state A!');
      return;
    }
    setCaptureA({
      name: 'Live Keyboard (Windows)',
      data: new Uint8Array(currentData),
      bytes: webhid.hasTable1 ? 1024 : 512,
    });
    setBackupStatus({ text: 'Captured State A (Windows baseline)', tone: 'success' });
  };

  const handleSetCaptureB = async () => {
    let currentData = matrixData;
    const readResult = await webhid.readMatrixData();
    if (readResult) currentData = readResult;

    if (!currentData) {
      alert('Connect keyboard to capture state B!');
      return;
    }
    setCaptureB({
      name: 'Live Keyboard (Mac Mode)',
      data: new Uint8Array(currentData),
      bytes: webhid.hasTable1 ? 1024 : 512,
    });
    setBackupStatus({ text: 'Captured State B (Mac Mode)', tone: 'success' });
  };

  const handleUploadCaptureA = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const text = await file.text();
        const obj = JSON.parse(text);
        if (Array.isArray(obj.matrix1024) && obj.matrix1024.length === 1024) {
          setCaptureA({
            name: `File: ${file.name}`,
            data: new Uint8Array(obj.matrix1024),
            bytes: inferCaptureBytes(obj),
          });
          setBackupStatus({ text: `Loaded State A from ${file.name}`, tone: 'success' });
        } else {
          alert('Invalid 1024-byte JSON dump');
        }
      } catch (err: any) {
        alert(`Error loading file A: ${err.message}`);
      }
    }
  };

  const handleUploadCaptureB = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const text = await file.text();
        const obj = JSON.parse(text);
        if (Array.isArray(obj.matrix1024) && obj.matrix1024.length === 1024) {
          setCaptureB({
            name: `File: ${file.name}`,
            data: new Uint8Array(obj.matrix1024),
            bytes: inferCaptureBytes(obj),
          });
          setBackupStatus({ text: `Loaded State B from ${file.name}`, tone: 'success' });
        } else {
          alert('Invalid 1024-byte JSON dump');
        }
      } catch (err: any) {
        alert(`Error loading file B: ${err.message}`);
      }
    }
  };

  const handleCalculateDiff = () => {
    if (!captureA || !captureB) {
      alert('Capture or upload both State A (Windows) and State B (Mac) first!');
      return;
    }

    // Compare only the tables both captures actually contain. A wired capture
    // has Table 0 only, so its zero-filled upper half must not be compared
    // against a real Table 1 from a wireless capture.
    const scope = Math.min(captureA.bytes, captureB.bytes);
    const diffs = webhid.compareDumps(
      captureA.data.slice(0, scope),
      captureB.data.slice(0, scope),
    );
    setDiffScope(scope);
    setDiffResults(diffs);
    webhid.log(
      `Calculated A ↔ B diff over ${scope} bytes: ${diffs.length} byte difference(s) found.`,
    );
  };

  return (
    <div className="stack">
      <section className="card">
        <div className="card-head">
          <div className="stack tight">
            <div className="eyebrow text-success">Factory baseline</div>
            <h3 className="card-title">Factory Windows baseline capture</h3>
            <p className="muted body-sm">
              Captures current working factory-reset state as{' '}
              <span className="mono">KNOWN_GOOD_FACTORY_WINDOWS.json</span>.
            </p>
          </div>

          <button type="button" onClick={handleCaptureFactoryWindows} className="btn primary">
            Capture factory baseline
          </button>
        </div>
      </section>

      <section className="card">
        <div className="stack tight">
          <div className="eyebrow">Recovery strategy</div>
          <h3 className="card-title">Multi-level restore &amp; recovery</h3>
          <p className="muted body-sm">
            Choose surgical, safe, or advanced raw recovery strategies.
          </p>
        </div>

        <div className="grid cols-2">
          <div className="tile">
            <div className="row between">
              <span className="body-sm strong text-warning">Surgical Fn Recovery</span>
              <span className="badge warning">Recommended</span>
            </div>
            <p className="muted body-xs">
              Restores <span className="mono">ONLY</span> Fn record (Matrix 53 = 13 00 00 00).
              Preserves current OS mode and all other bytes untouched.
            </p>
            <button type="button" onClick={handleSurgicalFnRecovery} className="btn sm warning block">
              Run surgical Fn recovery
            </button>
          </div>

          <div className="tile">
            <div className="row between">
              <span className="body-sm strong text-danger">Full Raw Configuration</span>
              <span className="badge danger">Advanced / Dangerous</span>
            </div>
            <p className="muted body-xs">
              Restores a 1024-byte matrix backup after read-back verification. Table 0 is restored on
              both links; Table 1 is written over 2.4 GHz only.
            </p>
            <div className="row">
              <input
                type="file"
                accept=".json"
                onChange={handleFileChange}
                className="file-input"
              />
              <button
                type="button"
                onClick={handleRestoreFullRaw}
                disabled={!selectedFile}
                className="btn sm danger"
              >
                Restore raw
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="stack tight">
          <div className="eyebrow text-accent">OS mode experiment</div>
          <h3 className="card-title">Windows ↔ Mac mode diff inspector</h3>
          <p className="muted body-sm">
            Capture keyboard in Windows mode (State A), switch physically (or upload JSON files), and
            calculate a byte-for-byte diff to isolate OS mode bytes.
          </p>
        </div>

        <div className="grid cols-3">
          <div className="tile">
            <div className="eyebrow">Step 1</div>
            <div className="body-sm strong">State A (Windows baseline)</div>
            <p className="muted body-xs">{captureA ? captureA.name : 'Not captured'}</p>
            <div className="stack tight">
              <button type="button" onClick={handleSetCaptureA} className="btn sm block">
                Capture live keyboard
              </button>
              <label className="btn sm block">
                Upload JSON A
                <input
                  type="file"
                  accept=".json"
                  onChange={handleUploadCaptureA}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="tile">
            <div className="eyebrow">Step 2</div>
            <div className="body-sm strong">State B (Mac Mode)</div>
            <p className="muted body-xs">{captureB ? captureB.name : 'Not captured'}</p>
            <div className="stack tight">
              <button type="button" onClick={handleSetCaptureB} className="btn sm block">
                Capture live keyboard
              </button>
              <label className="btn sm block">
                Upload JSON B
                <input
                  type="file"
                  accept=".json"
                  onChange={handleUploadCaptureB}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="tile">
            <div>
              <div className="eyebrow">Step 3</div>
              <div className="body-sm strong">Calculate A ↔ B diff</div>
              <p className="muted body-xs">
                Compares every byte offset across both 1024-byte dumps.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCalculateDiff}
              disabled={!captureA || !captureB}
              className="btn sm primary block"
            >
              Calculate A ↔ B diff
            </button>
          </div>
        </div>

        {diffResults && (
          <div className="stack tight divider-top">
            <div className="row between">
              <span className="body-sm strong">
                Byte differences found:{' '}
                <span className="text-accent mono">{diffResults.length}</span>
              </span>
              <span className="micro mono muted">
                Compared {diffScope} bytes · Candidates for Windows/Mac Mode Flag
              </span>
            </div>

            {diffResults.length === 0 ? (
              <div className="notice body-xs">
                <div>
                  <p className="strong no-margin">
                    No byte differences found between State A and State B.
                  </p>
                  <p className="muted mt-sm">
                    To find differences: connect the keyboard via WebHID and flip the physical OS
                    switch (or press Fn+W / Fn+A) between capturing State A and State B, or upload two
                    different JSON dump files above (e.g.{' '}
                    <span className="mono">KNOWN_GOOD_FACTORY_WINDOWS.json</span> vs a Mac dump).
                  </p>
                </div>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Offset</th>
                      <th>State A (Windows)</th>
                      <th>State B (Mac)</th>
                      <th>Target &amp; Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {diffResults.map((d, i) => (
                      <tr key={i}>
                        <td className="strong text-accent">{d.offsetHex}</td>
                        <td className="text-success">{d.valA}</td>
                        <td className="text-warning">{d.valB}</td>
                        <td className="body-xs muted">{d.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>

      {backupStatus && (
        <div
          className={`notice ${
            backupStatus.tone === 'success'
              ? 'success'
              : backupStatus.tone === 'error'
                ? 'error'
                : 'info'
          }`}
        >
          {backupStatus.text}
        </div>
      )}
    </div>
  );
};
