import React, { useEffect, useState } from 'react';
import { Check, RotateCcw, Sparkles } from 'lucide-react';
import { AULA_F75_LAYOUT, COLOR_PRESETS, type RgbConfigState } from '../types/hid';
import { rgbService } from '../services/rgbService';
import { KeyboardCanvas } from '../components/KeyboardCanvas';
import type { LinkKind } from '../services/transport';

interface PerKeyPageProps {
  linkKind: LinkKind | null;
}

export const PerKeyPage: React.FC<PerKeyPageProps> = ({ linkKind }) => {
  const [rgbState, setRgbState] = useState<RgbConfigState>(rgbService.getState());
  const [brushColor, setBrushColor] = useState('#00e5ff');
  const [saveStatus, setSaveStatus] = useState<{ text: string; tone: 'info' | 'success' | 'error' } | null>(null);

  useEffect(() => rgbService.subscribe(setRgbState), []);

  const paintKey = (matrixIdx: number) => {
    void rgbService.applyPerKeyPlanar({
      ...rgbService.getState().perKeyColors,
      [matrixIdx]: brushColor,
    });
  };

  const fillAll = () => {
    const filled: Record<number, string> = {};
    AULA_F75_LAYOUT.forEach((key) => {
      filled[key.matrixIdx] = brushColor;
    });
    void rgbService.applyPerKeyPlanar(filled);
  };

  const clearAll = () => {
    const cleared: Record<number, string> = {};
    AULA_F75_LAYOUT.forEach((key) => {
      cleared[key.matrixIdx] = '#000000';
    });
    void rgbService.applyPerKeyPlanar(cleared);
  };

  const gamerPreset = () => {
    const gamer: Record<number, string> = {};
    AULA_F75_LAYOUT.forEach((key) => {
      gamer[key.matrixIdx] = '#080c14';
    });
    [14, 9, 15, 21].forEach((idx) => {
      gamer[idx] = '#ff007f';
    });
    [82, 77, 83, 89].forEach((idx) => {
      gamer[idx] = '#00e5ff';
    });
    [7, 13, 19, 25, 31, 37, 43, 49, 55, 61].forEach((idx) => {
      gamer[idx] = '#ffb300';
    });
    [35, 81].forEach((idx) => {
      gamer[idx] = '#ffffff';
    });
    void rgbService.applyPerKeyPlanar(gamer);
  };

  const rainbow = () => {
    const gradient: Record<number, string> = {};
    AULA_F75_LAYOUT.forEach((key) => {
      gradient[key.matrixIdx] = hslToHex(Math.round((key.col / 16) * 360), 100, 50);
    });
    void rgbService.applyPerKeyPlanar(gradient);
  };

  const save = async () => {
    setSaveStatus({ text: 'Saving…', tone: 'info' });
    const ok = await rgbService.applyPerKeyPlanar(rgbService.getState().perKeyColors);
    setSaveStatus({
      text: ok ? 'Saved to keyboard memory' : 'Save failed',
      tone: ok ? 'success' : 'error',
    });
    window.setTimeout(() => setSaveStatus(null), 2500);
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="row between">
          <div className="row">
            <span className="field-label no-margin">Brush</span>
            <input
              type="color"
              aria-label="Brush colour"
              value={brushColor}
              onChange={(event) => setBrushColor(event.target.value)}
              className="color-input"
            />
            <span className="mono badge">{brushColor.toUpperCase()}</span>
            <div className="row tight divider-left">
              {COLOR_PRESETS.slice(0, 6).map((preset) => (
                <button
                  key={preset.hex}
                  type="button"
                  className={`swatch ${brushColor.toLowerCase() === preset.hex.toLowerCase() ? 'active' : ''}`}
                  style={{ backgroundColor: preset.hex }}
                  title={preset.label}
                  onClick={() => setBrushColor(preset.hex)}
                />
              ))}
            </div>
          </div>

          <div className="row">
            <button type="button" className="btn sm" onClick={fillAll}>
              Fill all
            </button>
            <button type="button" className="btn sm" onClick={gamerPreset}>
              WASD gamer
            </button>
            <button type="button" className="btn sm" onClick={rainbow}>
              <Sparkles size={14} strokeWidth={1.8} />
              Rainbow
            </button>
            <button type="button" className="btn sm danger" onClick={clearAll}>
              <RotateCcw size={14} strokeWidth={1.8} />
              Clear
            </button>
            <button type="button" className="btn sm primary" onClick={() => void save()}>
              <Check size={14} strokeWidth={1.8} />
              Save to keyboard
            </button>
          </div>
        </div>
        {saveStatus && (
          <span
            className={`badge ${
              saveStatus.tone === 'success'
                ? 'success'
                : saveStatus.tone === 'error'
                  ? 'danger'
                  : 'accent'
            }`}
          >
            {saveStatus.text}
          </span>
        )}
      </div>

      <section className="stage interactive">
        <KeyboardCanvas onPaintKey={paintKey} paintMode />
        <div className="stage-hint">
          Click any key to paint it with the active brush colour. Changes are written immediately.
        </div>
        {linkKind === 'wireless' && (
          <div className="hint text-warning">
            2.4 GHz per-key writes settle in about a second per update.
          </div>
        )}
      </section>

      <div className="card">
        <div className="card-head">
          <h3>Current static map</h3>
          <span className="meta">
            {Object.values(rgbState.perKeyColors).filter((color) => color && color !== '#000000').length}{' '}
            lit keys
          </span>
        </div>
        <p className="muted body-sm no-margin">
          The keyboard cannot report its stored per-key colours back, so this map reflects what this
          session has applied. Saving rewrites the same map to keyboard memory.
        </p>
      </div>
    </div>
  );
};

function hslToHex(h: number, s: number, l: number): string {
  const lightness = l / 100;
  const a = (s * Math.min(lightness, 1 - lightness)) / 100;
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = lightness - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}
