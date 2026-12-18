import React, { useState, useEffect } from 'react';
import {
  AULA_F75_LAYOUT,
  HID_USAGES,
  SHORTCUT_PRESETS,
  formatComboLabel,
  parseComboRecord,
  encodeComboBytes,
  MOD_LCTRL,
  MOD_LSHIFT,
  MOD_LALT,
  MOD_LWIN,
  MOD_RCTRL,
  MOD_RSHIFT,
  MOD_RALT,
  MOD_RWIN,
  type KeyRecord,
  type HIDUsageItem,
} from '../types/hid';

interface KeyRemapPanelProps {
  selectedMatrixIdx: number | null;
  records: Map<number, KeyRecord>;
  layer: 0 | 1;
  onSelectLayer: (layer: 0 | 1) => void;
  canEditFnLayer: boolean;
  onApplyRemap: (matrixIdx: number, usage: number) => void;
  onApplyComboRemap: (matrixIdx: number, rawBytes: [number, number, number, number]) => void;
  onSwapWinAlt: () => void;
  onResetKey: (matrixIdx: number) => void;
  onResetAll?: () => void;
}

export const KeyRemapPanel: React.FC<KeyRemapPanelProps> = ({
  selectedMatrixIdx,
  records,
  layer,
  onSelectLayer,
  canEditFnLayer,
  onApplyRemap,
  onApplyComboRemap,
  onSwapWinAlt,
  onResetKey,
  onResetAll,
}) => {
  const [remapMode, setRemapMode] = useState<'single' | 'shortcut' | 'presets'>('single');
  const [activeCategory, setActiveCategory] = useState<string>('Standard');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedUsage, setSelectedUsage] = useState<number | null>(null);

  // Shortcut builder state
  const [modLCtrl, setModLCtrl] = useState(false);
  const [modLShift, setModLShift] = useState(false);
  const [modLAlt, setModLAlt] = useState(false);
  const [modLWin, setModLWin] = useState(false);
  const [modRCtrl, setModRCtrl] = useState(false);
  const [modRShift, setModRShift] = useState(false);
  const [modRAlt, setModRAlt] = useState(false);
  const [modRWin, setModRWin] = useState(false);
  const [shortcutKeyUsage, setShortcutKeyUsage] = useState<number>(0x06); // Default 'C'

  // Reset states when selected physical key changes
  useEffect(() => {
    setSelectedUsage(null);
    setSearchQuery('');

    if (selectedMatrixIdx !== null) {
      const rec = records.get(selectedMatrixIdx);
      if (rec) {
        const combo = parseComboRecord(rec.bytes);
        setModLCtrl(!!(combo.modifiers & MOD_LCTRL));
        setModLShift(!!(combo.modifiers & MOD_LSHIFT));
        setModLAlt(!!(combo.modifiers & MOD_LALT));
        setModLWin(!!(combo.modifiers & MOD_LWIN));
        setModRCtrl(!!(combo.modifiers & MOD_RCTRL));
        setModRShift(!!(combo.modifiers & MOD_RSHIFT));
        setModRAlt(!!(combo.modifiers & MOD_RALT));
        setModRWin(!!(combo.modifiers & MOD_RWIN));
        setShortcutKeyUsage(combo.keyUsage || 0x06);
      }
    }
  }, [selectedMatrixIdx, records]);

  if (selectedMatrixIdx === null) {
    return (
      <div className="card empty-state remap-empty">
        <div className="eyebrow">Keymap &amp; shortcut inspector</div>
        <h3 className="card-title">No physical key selected</h3>
        <p className="muted body-xs max-prose">
          Click any key on the physical keyboard layout above to remap it to a single key or a
          custom key combination/shortcut.
        </p>

        <div className="row divider-top">
          <button type="button" onClick={onSwapWinAlt} className="btn sm">
            Swap Win &amp; Alt
          </button>
        </div>
      </div>
    );
  }

  const keyDef = AULA_F75_LAYOUT.find((k) => k.matrixIdx === selectedMatrixIdx);
  const record = records.get(selectedMatrixIdx);
  const currentBytes = record ? record.bytes : ([0, 0, 0, 0] as [number, number, number, number]);
  const currentLabel = formatComboLabel(currentBytes);
  const currentUsage = record ? record.hidUsage : 0;
  const isModified = record
    ? record.bytes.some((byte, index) => byte !== record.originalBytes[index])
    : false;

  const categories = ['Standard', 'Modifiers', 'Function', 'Navigation', 'Media', 'Special'];

  const filteredUsages = HID_USAGES.filter((u) => {
    const matchesCategory = activeCategory === 'All' || u.category === activeCategory;
    const matchesSearch =
      u.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      `0x${u.usage.toString(16)}`.includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const getModBitmask = () => {
    let mask = 0;
    if (modLCtrl) mask |= MOD_LCTRL;
    if (modLShift) mask |= MOD_LSHIFT;
    if (modLAlt) mask |= MOD_LALT;
    if (modLWin) mask |= MOD_LWIN;
    if (modRCtrl) mask |= MOD_RCTRL;
    if (modRShift) mask |= MOD_RSHIFT;
    if (modRAlt) mask |= MOD_RALT;
    if (modRWin) mask |= MOD_RWIN;
    return mask;
  };

  const handleApplySingle = () => {
    if (selectedUsage !== null) {
      onApplyRemap(selectedMatrixIdx, selectedUsage);
    }
  };

  const handleApplyShortcut = () => {
    const rawBytes = encodeComboBytes(getModBitmask(), shortcutKeyUsage);
    onApplyComboRemap(selectedMatrixIdx, rawBytes);
  };

  const handleApplyPreset = (modifiers: number, key: number) => {
    const rawBytes = encodeComboBytes(modifiers, key);
    onApplyComboRemap(selectedMatrixIdx, rawBytes);
  };

  const getUsageLabel = (usage: number) => {
    const found = HID_USAGES.find((u) => u.usage === usage);
    return found ? found.label : `0x${usage.toString(16).toUpperCase()}`;
  };

  return (
    <section className="card">
      <div className="card-head">
        <div className="stack tight">
          <div className="eyebrow">Keymap &amp; shortcut inspector</div>
          <h2 className="section-title">
            Physical key {keyDef ? keyDef.label : `#${selectedMatrixIdx}`}
          </h2>
          <div className="row">
            <span className="eyebrow">Layer</span>
            <div className="seg" role="tablist" aria-label="Remap layer">
              <button
                type="button"
                role="tab"
                aria-selected={layer === 0}
                onClick={() => onSelectLayer(0)}
                className={layer === 0 ? 'active' : ''}
              >
                Base layer
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={layer === 1}
                onClick={() => onSelectLayer(1)}
                disabled={!canEditFnLayer}
                title={
                  canEditFnLayer
                    ? 'Edit the Fn layer'
                    : 'Fn-layer editing requires the 2.4 GHz receiver'
                }
                className={layer === 1 ? 'active' : ''}
              >
                Fn layer
              </button>
            </div>
            {!canEditFnLayer && <span className="badge">2.4 GHz only</span>}
            {layer === 1 && <span className="badge info">Fn + key · 2.4 GHz</span>}
          </div>
        </div>

        <div className="row">
          <div className="row tight badge mono">
            <span>Matrix #{selectedMatrixIdx}</span>
            <span className="muted">|</span>
            <span className="text-accent strong">{currentLabel}</span>
          </div>
          {isModified && (
            <button
              type="button"
              onClick={() => onResetKey(selectedMatrixIdx)}
              className="btn sm danger"
            >
              Reset key
            </button>
          )}
          {onResetAll && (
            <button type="button" onClick={onResetAll} className="btn sm">
              Reset all
            </button>
          )}
        </div>
      </div>

      <div className="seg" role="tablist" aria-label="Remap mode">
        <button
          type="button"
          role="tab"
          aria-selected={remapMode === 'single'}
          onClick={() => setRemapMode('single')}
          className={remapMode === 'single' ? 'active' : ''}
        >
          Single key remap
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={remapMode === 'shortcut'}
          onClick={() => setRemapMode('shortcut')}
          className={remapMode === 'shortcut' ? 'active' : ''}
        >
          Custom shortcut / combo
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={remapMode === 'presets'}
          onClick={() => setRemapMode('presets')}
          className={remapMode === 'presets' ? 'active' : ''}
        >
          Preset shortcuts
        </button>
      </div>

      {remapMode === 'single' && (
        <div className="stack">
          <div className="row between">
            <div className="seg">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={activeCategory === cat ? 'active' : ''}
                  onClick={() => setActiveCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <input
              type="text"
              placeholder="Search usage…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input field-narrow"
            />
          </div>

          <div className="grid cols-6 usage-grid">
            {filteredUsages.map((item: HIDUsageItem) => {
              const isSelected =
                selectedUsage === item.usage ||
                (selectedUsage === null && currentUsage === item.usage);
              return (
                <button
                  key={item.usage + item.label}
                  type="button"
                  onClick={() => setSelectedUsage(item.usage)}
                  className={`tile selectable usage-tile ${isSelected ? 'active' : ''}`}
                >
                  <span className="label">{item.label}</span>
                  <span className="code">
                    0x{item.usage.toString(16).toUpperCase().padStart(2, '0')}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="toolbar-footer">
            <div className="micro mono muted">
              Target: Key {keyDef?.label} → New Usage:{' '}
              <span className="body-xs mono strong text-ink">
                {getUsageLabel(selectedUsage ?? currentUsage)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleApplySingle}
              disabled={selectedUsage === null || selectedUsage === currentUsage}
              className="btn primary"
            >
              Apply key remap
            </button>
          </div>
        </div>
      )}

      {remapMode === 'shortcut' && (
        <div className="stack">
          <div className="tile">
            <div className="eyebrow">1. Select modifiers (hold together)</div>

            <div className="grid cols-4">
              <label className="check-tile">
                <input
                  type="checkbox"
                  checked={modLCtrl}
                  onChange={(e) => setModLCtrl(e.target.checked)}
                />
                <span>Left Ctrl</span>
              </label>
              <label className="check-tile">
                <input
                  type="checkbox"
                  checked={modLShift}
                  onChange={(e) => setModLShift(e.target.checked)}
                />
                <span>Left Shift</span>
              </label>
              <label className="check-tile">
                <input
                  type="checkbox"
                  checked={modLAlt}
                  onChange={(e) => setModLAlt(e.target.checked)}
                />
                <span>Left Alt</span>
              </label>
              <label className="check-tile">
                <input
                  type="checkbox"
                  checked={modLWin}
                  onChange={(e) => setModLWin(e.target.checked)}
                />
                <span>Win / Cmd</span>
              </label>
            </div>
          </div>

          <div className="tile">
            <div className="eyebrow">2. Select trigger key</div>

            <div className="row">
              <select
                value={shortcutKeyUsage}
                onChange={(e) => setShortcutKeyUsage(Number(e.target.value))}
                className="input mono"
              >
                {HID_USAGES.filter((u) => u.usage !== 0x00 && u.category !== 'Modifiers').map((u) => (
                  <option key={u.usage + u.label} value={u.usage}>
                    {u.label} (0x{u.usage.toString(16).toUpperCase()})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="preview-box">
            <div>
              <div className="eyebrow text-accent">Shortcut preview</div>
              <div className="stat-xl mono mt-xs">
                {formatComboLabel(encodeComboBytes(getModBitmask(), shortcutKeyUsage))}
              </div>
            </div>

            <button type="button" onClick={handleApplyShortcut} className="btn primary">
              Apply combo shortcut
            </button>
          </div>
        </div>
      )}

      {remapMode === 'presets' && (
        <div className="stack">
          <p className="muted body-xs no-margin">
            Click any common productivity shortcut to map it directly to key{' '}
            <span className="strong text-ink">
              {keyDef?.label}
            </span>
            :
          </p>

          <div className="grid cols-4 preset-grid">
            {SHORTCUT_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handleApplyPreset(preset.modifiers, preset.key)}
                className="tile selectable"
              >
                <span className="body-xs strong">{preset.label}</span>
                <span className="micro mono muted strong">{preset.desc}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
