import React from 'react';
import { KeyboardCanvas } from '../components/KeyboardCanvas';
import { KeyRemapPanel } from '../components/KeyRemapPanel';
import type { KeyRecord } from '../types/hid';

interface RemapPageProps {
  selectedMatrixIdx: number | null;
  records: Map<number, KeyRecord>;
  layer: 0 | 1;
  canEditFnLayer: boolean;
  onSelectKey: (matrixIdx: number) => void;
  onSelectLayer: (layer: 0 | 1) => void;
  onApplyRemap: (matrixIdx: number, usage: number) => void;
  onApplyComboRemap: (
    matrixIdx: number,
    rawBytes: [number, number, number, number],
  ) => void;
  onSwapWinAlt: () => void;
  onResetKey: (matrixIdx: number) => void;
  onResetAll: () => void;
}

export const RemapPage: React.FC<RemapPageProps> = ({
  selectedMatrixIdx,
  records,
  layer,
  canEditFnLayer,
  onSelectKey,
  onSelectLayer,
  onApplyRemap,
  onApplyComboRemap,
  onSwapWinAlt,
  onResetKey,
  onResetAll,
}) => (
  <div className="stack">
    <section className="stage interactive">
      <KeyboardCanvas
        selectedMatrixIdx={selectedMatrixIdx}
        onSelectKey={onSelectKey}
        records={records}
        layer={layer}
      />
      <div className="stage-hint">Click the key you want to change</div>
    </section>

    <KeyRemapPanel
      selectedMatrixIdx={selectedMatrixIdx}
      records={records}
      layer={layer}
      onSelectLayer={onSelectLayer}
      canEditFnLayer={canEditFnLayer}
      onApplyRemap={onApplyRemap}
      onApplyComboRemap={onApplyComboRemap}
      onSwapWinAlt={onSwapWinAlt}
      onResetKey={onResetKey}
      onResetAll={onResetAll}
    />
  </div>
);
