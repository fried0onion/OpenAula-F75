import React from 'react';
import { Cpu, RefreshCw } from 'lucide-react';
import { SLEEP_TIMER_OPTIONS, sleepUnitsToSeconds } from '../types/hid';
import { ThemeToggle } from '../components/ThemeToggle';
import { KeyboardVariantPreview } from '../components/KeyboardVariantPreview';
import {
  KEYBOARD_VARIANTS,
  setKeyboardVariant,
  useKeyboardVariant,
} from '../lib/keyboardVariant';
import type { LinkKind } from '../services/transport';

interface SettingsPageProps {
  isConnected: boolean;
  detectedModel: string;
  vendorId: string;
  productId: string;
  linkKind: LinkKind | null;
  knobMode: number;
  winLocked: boolean;
  sleepTimerUnits: number;
  onSetKnobMode: (mode: 0 | 1) => void;
  onSetWindowsKeyLock: (locked: boolean) => void;
  onSetSleepTimer: (seconds: number) => void;
  onRefreshSettings: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  isConnected,
  detectedModel,
  vendorId,
  productId,
  linkKind,
  knobMode,
  winLocked,
  sleepTimerUnits,
  onSetKnobMode,
  onSetWindowsKeyLock,
  onSetSleepTimer,
  onRefreshSettings,
}) => {
  const sleepSeconds = sleepUnitsToSeconds(sleepTimerUnits);
  const hasCustomSleep = !SLEEP_TIMER_OPTIONS.some((option) => option.seconds === sleepSeconds);
  const keyboardVariant = useKeyboardVariant();

  return (
    <div className="stack">
      <div className="row between">
        <span className="muted" style={{ fontSize: '0.8rem' }}>
          These values are stored on the keyboard. Changing a control applies it immediately.
        </span>
        <button
          type="button"
          className="btn sm"
          onClick={onRefreshSettings}
          disabled={!isConnected}
          title="Read the current settings from the keyboard"
        >
          <RefreshCw size={14} strokeWidth={1.8} />
          Fetch current values
        </button>
      </div>

      <div className="cards two">
        <section className="card">
          <div className="card-head">
            <h3>Sleep after</h3>
            <span className="meta">{sleepSeconds === 0 ? 'Off' : `${sleepSeconds}s`}</span>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '0.78rem' }}>
            Turns the keyboard off after inactivity. Stored in 30-second units; 0 disables sleep.
          </p>
          <div className="seg vertical" aria-disabled={!isConnected}>
            {hasCustomSleep && sleepSeconds > 0 && (
              <button type="button" className="active" disabled>
                {sleepSeconds} seconds
              </button>
            )}
            {SLEEP_TIMER_OPTIONS.map((option) => (
              <button
                key={option.seconds}
                type="button"
                className={sleepSeconds === option.seconds ? 'active' : ''}
                disabled={!isConnected}
                onClick={() => onSetSleepTimer(option.seconds)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h3>Windows key lock</h3>
            <span className="badge">{winLocked ? 'locked' : 'unlocked'}</span>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '0.78rem' }}>
            Same as the physical Fn + Win shortcut. Prevents accidental Start-menu presses.
          </p>
          <div className="row between">
            <span style={{ fontSize: '0.84rem' }}>Lock the Windows key</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={winLocked}
                disabled={!isConnected}
                onChange={(event) => onSetWindowsKeyLock(event.target.checked)}
              />
              <span className="track" />
            </label>
          </div>

          <div className="card-head" style={{ marginTop: '0.4rem', paddingTop: '0.8rem', borderTop: '1px solid var(--color-line-soft)' }}>
            <h3>Rotary knob</h3>
            <span className="meta">{knobMode === 0 ? 'Volume' : 'Lighting'}</span>
          </div>
          <div className="row between">
            <div className="seg" aria-disabled={!isConnected}>
              <button
                type="button"
                className={knobMode === 0 ? 'active' : ''}
                disabled={!isConnected}
                onClick={() => onSetKnobMode(0)}
              >
                Volume
              </button>
              <button
                type="button"
                className={knobMode === 1 ? 'active' : ''}
                disabled={!isConnected}
                onClick={() => onSetKnobMode(1)}
              >
                Lighting
              </button>
            </div>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '0.76rem' }}>
            {knobMode === 0
              ? 'Rotate = volume · click = mute.'
              : 'Rotate = brightness · click = next effect.'}{' '}
            Long-pressing the knob for about 3 seconds also toggles this.
          </p>
        </section>
      </div>

      <div className="cards two">
        <section className="card">
          <div className="card-head">
            <h3>Device</h3>
            <Cpu size={16} strokeWidth={1.8} className="muted" />
          </div>
          <ul className="rows">
            <li>
              <span className="muted">Model</span>
              <span className="grow" style={{ textAlign: 'right', fontWeight: 600 }}>
                {detectedModel}
              </span>
            </li>
            <li>
              <span className="muted">USB IDs</span>
              <span className="grow mono" style={{ textAlign: 'right' }}>
                {vendorId} : {productId}
              </span>
            </li>
            <li>
              <span className="muted">Link</span>
              <span className="grow" style={{ textAlign: 'right' }}>
                {isConnected
                  ? linkKind === 'wireless'
                    ? '2.4 GHz receiver'
                    : 'Wired USB'
                  : 'Disconnected'}
              </span>
            </li>
          </ul>
        </section>

        <section className="card">
          <div className="card-head">
            <h3>Appearance</h3>
            <span className="meta">stored in this browser</span>
          </div>
          <div className="row between">
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>Theme</div>
              <div className="muted" style={{ fontSize: '0.76rem' }}>
                Dark is the default. Light mode keeps the same layout and accents.
              </div>
            </div>
            <ThemeToggle />
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '0.76rem' }}>
            Fn-lock and OS-mode switching are not exposed in software; use the physical shortcuts
            listed on the Shortcuts page.
          </p>
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <h3>Keyboard colourway</h3>
          <span className="meta">preview only</span>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: '0.8rem' }}>
          Selects which retail shell the overview, painter and effect thumbnails render. It never
          changes the keyboard.
        </p>
        <div className="variant-grid" role="radiogroup" aria-label="Keyboard colourway">
          {KEYBOARD_VARIANTS.map((option) => {
            const active = keyboardVariant === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`variant-card ${active ? 'active' : ''}`}
                onClick={() => setKeyboardVariant(option.id)}
              >
                <div className="variant-preview">
                  <KeyboardVariantPreview variant={option.id} />
                </div>
                <div className="variant-body">
                  <strong>{option.label}</strong>
                  <span>{option.description}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
