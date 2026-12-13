import React from 'react';
import { KeyRound, Zap } from 'lucide-react';

export const MacrosPage: React.FC = () => (
  <div className="stack">
    <section className="welcome" style={{ alignItems: 'flex-start' }}>
      <div>
        <h2>Macros are not available yet</h2>
        <p>
          The AULA F75 macro store is documented but not implemented in this configurator. Reading
          or writing sequences would require new device-protocol support, which is deliberately not
          part of this release. Nothing on this page writes to the keyboard.
        </p>
      </div>
      <span className="badge">planned</span>
    </section>

    <div className="cards two">
      <section className="card">
        <div className="card-head">
          <h3>Use Remap for key combinations</h3>
          <KeyRound size={16} strokeWidth={1.8} className="muted" />
        </div>
        <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
          A single key can already send a modifier combination such as Ctrl+C or Ctrl+Shift+Z. The
          Remap page includes a combo builder and 19 ready-made presets.
        </p>
      </section>

      <section className="card">
        <div className="card-head">
          <h3>Use Shortcuts for firmware Fn combos</h3>
          <Zap size={16} strokeWidth={1.8} className="muted" />
        </div>
        <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
          Fn-layer media, lighting and navigation shortcuts are fixed in firmware. The Shortcuts
          page lists them by OS mode and can be searched.
        </p>
      </section>
    </div>
  </div>
);
