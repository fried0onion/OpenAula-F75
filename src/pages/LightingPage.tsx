import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Power, RefreshCw, Sun, Zap } from 'lucide-react';
import {
  AULA_RGB_EFFECTS,
  COLOR_PRESETS,
  type RgbConfigState,
  type RgbHardwareEffect,
} from '../types/hid';
import { rgbService } from '../services/rgbService';
import { EffectPreview } from '../components/EffectPreview';
import { KeyboardCanvas } from '../components/KeyboardCanvas';
import type { LinkKind } from '../services/transport';

interface LightingPageProps {
  isConnected: boolean;
  linkKind: LinkKind | null;
}

const CATEGORIES = ['all', 'motion', 'reactive', 'ambient', 'static'] as const;

export const LightingPage: React.FC<LightingPageProps> = ({ isConnected, linkKind }) => {
  const [rgbState, setRgbState] = useState<RgbConfigState>(rgbService.getState());
  const [mode, setMode] = useState<'studio' | 'simple'>('studio');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('all');
  const [hexInput, setHexInput] = useState((rgbService.getState().staticColor || '#00E5FF').toUpperCase());

  useEffect(() => {
    const unsubscribe = rgbService.subscribe((state) => {
      setRgbState(state);
      if (state.staticColor) {
        const formatted = state.staticColor.startsWith('#')
          ? state.staticColor.toUpperCase()
          : `#${state.staticColor}`.toUpperCase();
        setHexInput(formatted);
      }
    });
    return unsubscribe;
  }, []);

  const simpleEffects = AULA_RGB_EFFECTS.filter((effect) => effect.id !== 0).sort(
    (a, b) => a.id - b.id,
  );
  const currentSimpleIndex = simpleEffects.findIndex((effect) => effect.id === rgbState.effectId);
  const currentSimpleEffect =
    currentSimpleIndex >= 0 ? simpleEffects[currentSimpleIndex] : null;
  const activeEffect = AULA_RGB_EFFECTS.find((effect) => effect.id === rgbState.effectId);
  const filteredEffects =
    category === 'all'
      ? AULA_RGB_EFFECTS
      : AULA_RGB_EFFECTS.filter((effect) => effect.category === category);

  const applyEffect = (effect: RgbHardwareEffect) => {
    const colorful = effect.hasColor ? rgbState.colorful : true;
    void rgbService.setHardwareEffect(
      effect.id,
      rgbState.brightness,
      rgbState.speed,
      colorful,
      rgbState.staticColor,
    );
  };

  const cycleEffect = (direction: 1 | -1) => {
    if (!simpleEffects.length) return;
    const base = currentSimpleIndex >= 0 ? currentSimpleIndex : direction > 0 ? -1 : 0;
    const next = (base + direction + simpleEffects.length) % simpleEffects.length;
    applyEffect(simpleEffects[next]);
  };

  const setBrightness = (value: number) => {
    const clamped = Math.max(1, Math.min(4, value));
    void rgbService.setHardwareEffect(
      rgbState.effectId,
      clamped,
      rgbState.speed,
      rgbState.colorful,
      rgbState.staticColor,
    );
  };

  const setSpeed = (value: number) => {
    const clamped = Math.max(0, Math.min(4, value));
    void rgbService.setHardwareEffect(
      rgbState.effectId,
      rgbState.brightness,
      clamped,
      rgbState.colorful,
      rgbState.staticColor,
    );
  };

  const setColor = (hex: string) => {
    const formatted = hex.startsWith('#') ? hex.toUpperCase() : `#${hex}`.toUpperCase();
    setHexInput(formatted);
    void rgbService.setEffectColor(formatted);
  };

  const normalizeHex = (raw: string) => {
    const cleaned = raw.trim().replace(/^#+/, '').replace(/[^0-9a-fA-F]/g, '');
    return `#${cleaned}`.toUpperCase().slice(0, 7);
  };

  const activeLabel = rgbState.activeSoftwareAnim
    ? `Streaming: ${rgbState.activeSoftwareAnim}`
    : rgbState.customMode
      ? 'Per-key custom map'
      : rgbState.effectId === 0
        ? 'LEDs off'
        : activeEffect?.name ?? `Effect #${rgbState.effectId}`;

  return (
    <div className="stack">
      <div className="card">
        <div className="row between" style={{ flexWrap: 'wrap' }}>
          <div className="row">
            <div className="seg" role="tablist" aria-label="Lighting mode">
              <button
                type="button"
                className={mode === 'studio' ? 'active' : ''}
                onClick={() => setMode('studio')}
              >
                Studio
              </button>
              <button
                type="button"
                className={mode === 'simple' ? 'active' : ''}
                onClick={() => setMode('simple')}
              >
                Simple
              </button>
            </div>
            <span className="badge accent">{activeLabel}</span>
          </div>
          <div className="row">
            {isConnected && (
              <button
                type="button"
                className="btn sm"
                onClick={() => void rgbService.readDeviceConfig()}
                title="Read the current lighting block from the keyboard"
              >
                <RefreshCw size={14} strokeWidth={1.8} />
                Fetch
              </button>
            )}
            <button
              type="button"
              className={`btn sm ${rgbState.effectId === 0 ? 'danger' : ''}`}
              onClick={() => void rgbService.setHardwareEffect(0)}
            >
              <Power size={14} strokeWidth={1.8} />
              {rgbState.effectId === 0 ? 'LEDs off' : 'Turn off'}
            </button>
          </div>
        </div>

        {linkKind === 'wireless' && (
          <p className="muted" style={{ fontSize: '0.78rem', margin: 0 }}>
            Running over 2.4 GHz. Hardware effects, colour palettes and static per-key colours are
            available. Software streaming lives on the Music page and requires the USB cable.
          </p>
        )}
      </div>

      {mode === 'simple' ? (
        <div className="cards two">
          <div className="card">
            <div className="card-head">
              <h3>Cycle built-in effects</h3>
              <span className="meta">{simpleEffects.length} effects</span>
            </div>
            <div
              style={{
                textAlign: 'center',
                padding: '1.2rem',
                borderRadius: 12,
                border: '1px solid var(--color-line-soft)',
                background: 'var(--color-well)',
              }}
            >
              <div className="mono faint" style={{ fontSize: '0.68rem', textTransform: 'uppercase' }}>
                Current effect
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                {currentSimpleEffect?.name ?? activeEffect?.name ?? `Effect #${rgbState.effectId}`}
              </div>
              <div className="mono muted" style={{ fontSize: '0.72rem' }}>
                ID {rgbState.effectId} · {rgbState.colorful ? 'spectrum' : 'single colour'}
              </div>
            </div>
            <div className="row">
              <button type="button" className="btn" style={{ flex: 1 }} onClick={() => cycleEffect(-1)}>
                <ChevronLeft size={16} strokeWidth={1.8} />
                Previous
              </button>
              <button
                type="button"
                className="btn primary"
                style={{ flex: 1 }}
                onClick={() => cycleEffect(1)}
              >
                Next
                <ChevronRight size={16} strokeWidth={1.8} />
              </button>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h3>Brightness &amp; speed</h3>
              <Zap size={15} strokeWidth={1.8} className="muted" />
            </div>
            <div className="field">
              <label htmlFor="simple-brightness">Brightness</label>
              <div className="slider">
                <input
                  id="simple-brightness"
                  type="range"
                  min={1}
                  max={4}
                  step={1}
                  value={rgbState.brightness || 4}
                  style={{ ['--p' as string]: `${((rgbState.brightness - 1) / 3) * 100}%` }}
                  onChange={(event) => setBrightness(Number(event.target.value))}
                />
                <output>{rgbState.brightness * 25}%</output>
              </div>
            </div>
            <div className="field">
              <label htmlFor="simple-speed">Speed</label>
              <div className="slider">
                <input
                  id="simple-speed"
                  type="range"
                  min={0}
                  max={4}
                  step={1}
                  value={rgbState.speed}
                  style={{ ['--p' as string]: `${(rgbState.speed / 4) * 100}%` }}
                  onChange={(event) => setSpeed(Number(event.target.value))}
                />
                <output>Level {rgbState.speed + 1}/5</output>
              </div>
            </div>
            <p className="muted" style={{ fontSize: '0.76rem', margin: 0 }}>
              Changes apply to the current hardware effect. Connect over USB for software
              animations and the painter.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="cards two">
            <section className="card">
              <div className="card-head">
                <h3>Effects</h3>
                <span className="meta">{filteredEffects.length} available</span>
              </div>
              <div className="seg">
                {CATEGORIES.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={category === option ? 'active' : ''}
                    onClick={() => setCategory(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
              <div className="effect-grid">
                {filteredEffects.map((effect) => {
                  const selected =
                    rgbState.effectId === effect.id &&
                    !rgbState.customMode &&
                    !rgbState.activeSoftwareAnim;
                  return (
                    <button
                      key={effect.id}
                      type="button"
                      className={`effect ${selected ? 'active' : ''}`}
                      onClick={() => applyEffect(effect)}
                      title={effect.description}
                    >
                      <EffectPreview
                        effectId={effect.id}
                        config={{
                          brightness: rgbState.brightness,
                          speed: rgbState.speed,
                          colorful: rgbState.colorful,
                          staticColor: rgbState.staticColor,
                        }}
                      />
                      <span className="name">{effect.name}</span>
                      {effect.category === 'reactive' && <em className="tag">reacts to typing</em>}
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="stack">
              <section className="stage" style={{ padding: '0.6rem' }}>
                <KeyboardCanvas animate appearance="lighting" />
              </section>

              <section className="card">
                <div className="card-head">
                  <h3>Tune</h3>
                  <Sun size={15} strokeWidth={1.8} className="muted" />
                </div>
                <div className="field">
                  <label htmlFor="brightness">Brightness</label>
                  <div className="slider">
                    <input
                      id="brightness"
                      type="range"
                      min={1}
                      max={4}
                      step={1}
                      value={rgbState.brightness || 4}
                      style={{ ['--p' as string]: `${((rgbState.brightness - 1) / 3) * 100}%` }}
                      onChange={(event) => setBrightness(Number(event.target.value))}
                    />
                    <output>{rgbState.brightness * 25}%</output>
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="speed">Speed</label>
                  <div className="slider">
                    <input
                      id="speed"
                      type="range"
                      min={0}
                      max={4}
                      step={1}
                      value={rgbState.speed}
                      style={{ ['--p' as string]: `${(rgbState.speed / 4) * 100}%` }}
                      onChange={(event) => setSpeed(Number(event.target.value))}
                    />
                    <output>Level {rgbState.speed + 1}/5</output>
                  </div>
                </div>

                <div className="row between" style={{ paddingTop: '0.4rem', borderTop: '1px solid var(--color-line-soft)' }}>
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>Spectrum</div>
                    <div className="muted" style={{ fontSize: '0.74rem' }}>
                      {activeEffect?.hasColor === false
                        ? 'This effect is fixed to rainbow colours.'
                        : 'Animated spectrum or a single chosen colour.'}
                    </div>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={rgbState.colorful}
                      disabled={activeEffect?.hasColor === false}
                      onChange={() => {
                        void rgbService.setHardwareEffect(
                          rgbState.effectId,
                          rgbState.brightness,
                          rgbState.speed,
                          !rgbState.colorful,
                          rgbState.staticColor,
                        );
                      }}
                    />
                    <span className="track" />
                  </label>
                </div>
              </section>

              <section className="card">
                <div className="card-head">
                  <h3>Colour</h3>
                  <span className="meta">{rgbState.staticColor}</span>
                </div>
                <div className="row" style={{ gap: '0.45rem' }}>
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.hex}
                      type="button"
                      className={`swatch ${
                        !rgbState.colorful &&
                        rgbState.staticColor.toLowerCase() === preset.hex.toLowerCase()
                          ? 'active'
                          : ''
                      }`}
                      style={{ backgroundColor: preset.hex }}
                      title={`${preset.label} (${preset.hex})`}
                      onClick={() => setColor(preset.hex)}
                    />
                  ))}
                </div>
                <div className="row">
                  <input
                    type="color"
                    aria-label="Pick a colour"
                    value={
                      rgbState.staticColor.startsWith('#') && rgbState.staticColor.length === 7
                        ? rgbState.staticColor
                        : '#00e5ff'
                    }
                    onChange={(event) => setColor(event.target.value)}
                    style={{ width: 38, height: 38, borderRadius: 9, border: 0, background: 'transparent' }}
                  />
                  <input
                    className="input mono"
                    style={{ maxWidth: 130 }}
                    value={hexInput}
                    maxLength={7}
                    onChange={(event) => {
                      const value = normalizeHex(event.target.value);
                      setHexInput(value);
                      if (/^#[0-9A-F]{6}$/.test(value)) setColor(value);
                    }}
                    onBlur={() => {
                      if (!/^#[0-9A-F]{6}$/.test(hexInput)) {
                        setHexInput(rgbState.staticColor.toUpperCase());
                      }
                    }}
                  />
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
