import React, { useState } from 'react';
import { webhid } from '../services/webhid';
import { Wrench, Key, RefreshCw, AlertTriangle, Command } from 'lucide-react';

interface FnWinRepairWidgetProps {
  onRefresh?: () => void;
}

type StatusTone = 'success' | 'error' | 'info';

interface RepairStatus {
  text: string;
  tone: StatusTone;
}

export const FnWinRepairWidget: React.FC<FnWinRepairWidgetProps> = ({ onRefresh }) => {
  const [status, setStatus] = useState<RepairStatus | null>(null);

  // 1. Fix Windows Key (Matrix 11 -> 0xE3 [0, 0x08, 0, 0])
  const handleFixWinKey = async () => {
    setStatus({
      text: 'Resetting Windows key (Matrix 11) to Left Win (0xE3)...',
      tone: 'info',
    });
    const success = await webhid.writeKeyRemap(11, 0xE3);
    if (success) {
      setStatus({
        text: '✓ Windows key restored (Matrix 11 -> Left Win 0xE3). If still unresponsive, press Fn + Win on physical keyboard to turn off hardware Win Lock!',
        tone: 'success',
      });
      if (onRefresh) onRefresh();
    } else {
      setStatus({ text: '❌ Failed to write Windows key remap.', tone: 'error' });
    }
  };

  // 2. Restore Fn key (Matrix 53 -> 0xFF [13, 0, 0, 0])
  const handleRestoreFnKey = async () => {
    setStatus({
      text: 'Surgically restoring Fn key (Matrix 53 -> 13 00 00 00)...',
      tone: 'info',
    });
    const success = await webhid.surgicalFnRecovery();
    if (success) {
      setStatus({
        text: '✓ Fn key surgically restored (Matrix 53 -> [13, 0, 0, 0])!',
        tone: 'success',
      });
      if (onRefresh) onRefresh();
    } else {
      setStatus({ text: '❌ Failed to restore Fn key.', tone: 'error' });
    }
  };

  // 3. Reset Win & Alt Keys (Matrix 11 -> 0xE3, Matrix 17 -> 0xE2)
  const handleResetWinAlt = async () => {
    setStatus({
      text: 'Resetting Win (Matrix 11) and LAlt (Matrix 17) to factory defaults...',
      tone: 'info',
    });
    const winOk = await webhid.writeKeyRemap(11, 0xE3);
    const altOk = await webhid.writeKeyRemap(17, 0xE2);
    if (winOk && altOk) {
      setStatus({
        text: '✓ Windows (0xE3) & Left Alt (0xE2) reset to factory defaults! If Win/Alt still feel swapped, press Fn + W on your keyboard to switch back to Windows Mode.',
        tone: 'success',
      });
      if (onRefresh) onRefresh();
    } else {
      setStatus({ text: '❌ Failed to reset Windows and Left Alt keys.', tone: 'error' });
    }
  };

  return (
    <section className="card">
      <div className="card-head">
        <div className="row">
          <span className="icon-tile warning">
            <Wrench size={16} strokeWidth={1.8} />
          </span>
          <div>
            <div className="eyebrow text-warning">Hardware repair toolkit</div>
            <h3 className="card-title mt-xs">
              Fn &amp; Windows key quick repair
            </h3>
          </div>
        </div>
        <span className="badge warning">Surgical repair</span>
      </div>

      <p className="muted body-sm">
        Quick solutions for common AULA F75 Fn/Win issues (accidental Win Lock, corrupted Fn key, or
        Mac mode swaps).
      </p>

      <div className="grid cols-3">
        <button type="button" onClick={handleFixWinKey} className="tile selectable">
          <span className="row between">
            <span className="row tight body-sm strong">
              <Command size={14} strokeWidth={1.8} className="text-warning" />
              Reset Win key
            </span>
            <span className="micro mono muted">Matrix #11</span>
          </span>
          <span className="muted body-xs">
            Resets Windows key mapping to Left Win (<span className="mono text-accent">0xE3</span>).
          </span>
        </button>

        <button type="button" onClick={handleRestoreFnKey} className="tile selectable">
          <span className="row between">
            <span className="row tight body-sm strong">
              <Key size={14} strokeWidth={1.8} className="text-info" />
              Restore Fn key
            </span>
            <span className="micro mono muted">Matrix #53</span>
          </span>
          <span className="muted body-xs">
            Surgically restores physical Fn key to{' '}
            <span className="mono text-accent">13 00 00 00</span>.
          </span>
        </button>

        <button type="button" onClick={handleResetWinAlt} className="tile selectable">
          <span className="row between">
            <span className="row tight body-sm strong">
              <RefreshCw size={14} strokeWidth={1.8} className="text-accent" />
              Reset Win &amp; Alt defaults
            </span>
            <span className="micro mono muted">#11 &amp; #17</span>
          </span>
          <span className="muted body-xs">
            Resets both Win and Left Alt to standard factory mappings.
          </span>
        </button>
      </div>

      <div className="notice warning">
        <AlertTriangle size={16} strokeWidth={1.8} />
        <div className="body-xs">
          <strong className="strong">Hardware shortcut guides:</strong>
          <br />
          • <span className="mono text-warning">Fn + Win</span> = Toggle Windows Key Lock ON/OFF.
          <br />• <span className="mono text-accent">Fn + W</span> = Switch between Windows Mode and
          Mac Mode.
        </div>
      </div>

      {status && (
        <div className={`notice ${status.tone === 'success' ? 'success' : status.tone === 'error' ? 'error' : 'info'}`}>
          {status.text}
        </div>
      )}
    </section>
  );
};
