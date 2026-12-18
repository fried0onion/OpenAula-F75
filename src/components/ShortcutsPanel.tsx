import React, { useMemo, useState } from 'react';
import {
  Bluetooth,
  Command,
  Info,
  Keyboard,
  Lightbulb,
  Monitor,
  Radio,
  Search,
  SlidersHorizontal,
  Smartphone,
  Volume2,
} from 'lucide-react';

type ModeId = 'windows' | 'macos' | 'android';
type IconComponent = React.ComponentType<{ size?: number; strokeWidth?: number }>;

interface Shortcut {
  keys: string[];
  action: string;
  note?: string;
}

interface ShortcutGroup {
  id: string;
  title: string;
  description: string;
  icon: IconComponent;
  items: Shortcut[];
}

const OS_MODES: Array<{ id: ModeId; label: string; icon: IconComponent }> = [
  { id: 'windows', label: 'Windows', icon: Monitor },
  { id: 'macos', label: 'macOS', icon: Command },
  { id: 'android', label: 'Android', icon: Smartphone },
];

const SYSTEM_SHORTCUTS: Shortcut[] = [
  { keys: ['Fn', 'W'], action: 'Windows mode' },
  { keys: ['Fn', 'E'], action: 'macOS mode' },
  { keys: ['Fn', 'Q'], action: 'Android mode' },
  { keys: ['Fn', 'Win'], action: 'Lock or unlock the Windows key' },
  {
    keys: ['Fn', '1 / 2 / 3'],
    action: 'Switch Bluetooth host',
    note: 'Short press to switch; hold 3–5 s to pair.',
  },
  {
    keys: ['Fn', '~'],
    action: 'Re-pair the 2.4 GHz receiver',
    note: 'Hold for about 3 s.',
  },
  { keys: ['Fn', 'B'], action: 'Show battery level on the number row' },
  {
    keys: ['Fn', 'Esc'],
    action: 'Factory reset keyboard and lighting',
    note: 'Hold 3 s. Saved Bluetooth pairings are kept.',
  },
  {
    keys: ['Fn'],
    action: 'Check connection and OS mode',
    note: 'Hold Fn: Q / W / E show the OS mode, 1–3 / ~ / 4 show the link.',
  },
];

const WINDOWS_F_ROW: Shortcut[] = [
  { keys: ['Fn', 'F1'], action: 'Screen brightness down' },
  { keys: ['Fn', 'F2'], action: 'Screen brightness up' },
  { keys: ['Fn', 'F3'], action: 'Switch window' },
  { keys: ['Fn', 'F4'], action: 'Open File Explorer' },
  { keys: ['Fn', 'F5'], action: 'Backlight brightness down' },
  { keys: ['Fn', 'F6'], action: 'Backlight brightness up' },
  { keys: ['Fn', 'F7'], action: 'Previous track' },
  { keys: ['Fn', 'F8'], action: 'Play / pause' },
  { keys: ['Fn', 'F9'], action: 'Next track' },
  { keys: ['Fn', 'F10'], action: 'Mute' },
  { keys: ['Fn', 'F11'], action: 'Volume down' },
  { keys: ['Fn', 'F12'], action: 'Volume up' },
];

const MAC_F_ROW: Shortcut[] = [
  { keys: ['F1'], action: 'Screen brightness down' },
  { keys: ['F2'], action: 'Screen brightness up' },
  { keys: ['F3'], action: 'Mission Control' },
  { keys: ['F4'], action: 'Launchpad' },
  { keys: ['F5'], action: 'Backlight brightness down' },
  { keys: ['F6'], action: 'Backlight brightness up' },
  { keys: ['F7'], action: 'Previous track' },
  { keys: ['F8'], action: 'Play / pause' },
  { keys: ['F9'], action: 'Next track' },
  { keys: ['F10'], action: 'Mute' },
  { keys: ['F11'], action: 'Volume down' },
  { keys: ['F12'], action: 'Volume up' },
];

const ANDROID_F_ROW: Shortcut[] = [
  { keys: ['F1'], action: 'Screen brightness down' },
  { keys: ['F2'], action: 'Screen brightness up' },
  { keys: ['F3'], action: 'Switch window' },
  { keys: ['F4'], action: 'Home' },
  { keys: ['F5'], action: 'Backlight brightness down' },
  { keys: ['F6'], action: 'Backlight brightness up' },
  { keys: ['F7'], action: 'Back' },
  { keys: ['F8'], action: 'Play / pause' },
  { keys: ['F9'], action: 'Forward' },
  { keys: ['F10'], action: 'Mute' },
  { keys: ['F11'], action: 'Volume down' },
  { keys: ['F12'], action: 'Volume up' },
];

const F_ROW: Record<ModeId, Shortcut[]> = {
  windows: WINDOWS_F_ROW,
  macos: MAC_F_ROW,
  android: ANDROID_F_ROW,
};

const LIGHTING_SHORTCUTS: Shortcut[] = [
  { keys: ['Fn', 'Tab'], action: 'Cycle lighting colour' },
  { keys: ['Fn', '|'], action: 'Cycle lighting effect' },
  { keys: ['Fn', '↑ / ↓'], action: 'Backlight brightness up / down' },
  { keys: ['Fn', '← / →'], action: 'Lighting speed down / up' },
  { keys: ['Fn', '8'], action: 'Charging indicator light effect' },
];

const NAVIGATION_SHORTCUTS: Shortcut[] = [
  { keys: ['Fn', 'U'], action: 'Print Screen' },
  { keys: ['Fn', 'I'], action: 'Scroll Lock' },
  { keys: ['Fn', 'O'], action: 'Pause / Break' },
  { keys: ['Fn', 'Del'], action: 'Insert' },
  { keys: ['Fn', 'End'], action: 'Home' },
];

const KNOB_SHORTCUTS: Shortcut[] = [
  {
    keys: ['Rotate'],
    action: 'Adjust volume or backlight brightness',
    note: 'Depends on the active knob mode.',
  },
  {
    keys: ['Press'],
    action: 'Mute or jump to the next lighting effect',
    note: 'Depends on the active knob mode.',
  },
  {
    keys: ['Hold'],
    action: 'Switch the knob between volume and lighting',
    note: 'Hold for 3–5 s.',
  },
];

const modeDescription: Record<ModeId, string> = {
  windows: 'F1–F12 stay as standard function keys. Hold Fn for these media actions.',
  macos: 'Media actions work on a single press. Hold Fn for standard F1–F12.',
  android: 'Media actions work on a single press. Hold Fn for standard F1–F12.',
};

const KeyCap: React.FC<{ children: React.ReactNode; wide?: boolean }> = ({
  children,
  wide,
}) => (
  <kbd className={`shortcut-key ${wide ? 'shortcut-key-wide' : ''}`}>{children}</kbd>
);

const ShortcutRow: React.FC<{ shortcut: Shortcut }> = ({ shortcut }) => (
  <li className="shortcut-row">
    <div className="shortcut-keys">
      {shortcut.keys.map((key, index) => (
        <React.Fragment key={`${key}-${index}`}>
          {index > 0 && <span className="shortcut-plus">+</span>}
          <KeyCap wide={key.length > 2}>{key}</KeyCap>
        </React.Fragment>
      ))}
    </div>
    <div className="shortcut-action">
      <p className="body-sm strong">{shortcut.action}</p>
      {shortcut.note && <p className="note">{shortcut.note}</p>}
    </div>
  </li>
);

const GroupCard: React.FC<{ group: ShortcutGroup; count: number }> = ({
  group,
  count,
}) => {
  const Icon = group.icon;
  return (
    <section className="card flush">
      <header className="card-head">
        <div className="row full">
          <span className="shortcut-group-icon">
            <Icon size={16} strokeWidth={1.8} />
          </span>
          <div className="stack tight grow">
            <div className="row between">
              <h2 className="card-title">{group.title}</h2>
              <span className="badge">{count}</span>
            </div>
            <p className="muted body-xs">{group.description}</p>
          </div>
        </div>
      </header>
      <ul className="list-plain">
        {group.items.map((shortcut, index) => (
          <ShortcutRow key={`${group.id}-${index}`} shortcut={shortcut} />
        ))}
      </ul>
    </section>
  );
};

export const ShortcutsPanel: React.FC = () => {
  const [mode, setMode] = useState<ModeId>('windows');
  const [query, setQuery] = useState('');

  const groups = useMemo<ShortcutGroup[]>(
    () => [
      {
        id: 'system',
        title: 'System & connection',
        description: 'Switch operating-system modes, hosts and wireless links.',
        icon: Radio,
        items: SYSTEM_SHORTCUTS,
      },
      {
        id: 'f-row',
        title: `F-row · ${OS_MODES.find((item) => item.id === mode)?.label ?? 'Windows'}`,
        description: modeDescription[mode],
        icon: mode === 'windows' ? Monitor : mode === 'macos' ? Command : Smartphone,
        items: F_ROW[mode],
      },
      {
        id: 'lighting',
        title: 'Lighting',
        description: 'Effects, colour, brightness and speed are adjusted on the keyboard.',
        icon: Lightbulb,
        items: LIGHTING_SHORTCUTS,
      },
      {
        id: 'navigation',
        title: 'Navigation keys',
        description: 'The compact layout moves these keys onto the Fn layer.',
        icon: Keyboard,
        items: NAVIGATION_SHORTCUTS,
      },
      {
        id: 'knob',
        title: 'Multifunction knob',
        description: 'The knob works in volume or lighting mode.',
        icon: SlidersHorizontal,
        items: KNOB_SHORTCUTS,
      },
    ],
    [mode],
  );

  const normalizedQuery = query.trim().toLowerCase();

  const filteredGroups = useMemo(() => {
    if (!normalizedQuery) return groups;
    return groups
      .map((group) => ({
        ...group,
        items: group.items.filter((shortcut) =>
          [shortcut.action, shortcut.note ?? '', ...shortcut.keys]
            .join(' ')
            .toLowerCase()
            .includes(normalizedQuery),
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [groups, normalizedQuery]);

  const visibleCount = filteredGroups.reduce(
    (sum, group) => sum + group.items.length,
    0,
  );
  const totalCount = groups.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <div className="stack">
      <section className="card shortcuts-hero">
        <div className="shortcuts-hero-glow" />
        <div className="shortcuts-hero-content stack">
          <div className="row between">
            <div className="row top">
              <div className="icon-tile lg">
                <span className="mono body-sm strong">Fn</span>
              </div>
              <div className="stack tight grow">
                <div className="eyebrow">On-keyboard reference</div>
                <h2 className="section-title">AULA F75 shortcuts</h2>
                <p className="muted body-sm">
                  Every firmware shortcut in one place. These work directly on the keyboard — no
                  OpenAula connection needed. F-row behaviour follows the OS mode selected with Fn
                  + Q / W / E.
                </p>
              </div>
            </div>

            <div className="row">
              <span className="badge">
                <Keyboard size={12} strokeWidth={1.8} />
                {normalizedQuery ? `${visibleCount} / ${totalCount}` : totalCount} shortcuts
              </span>
              <span className="badge">
                <Bluetooth size={12} strokeWidth={1.8} />
                BT · 2.4 GHz · USB
              </span>
              <span className="badge">
                <Volume2 size={12} strokeWidth={1.8} />
                Knob
              </span>
            </div>
          </div>

          <div className="row between divider-top">
            <div className="row">
              <span className="eyebrow">F-row mode</span>
              <div className="seg" role="tablist" aria-label="F-row OS mode">
                {OS_MODES.map((option) => {
                  const Icon = option.icon;
                  const active = mode === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={active ? 'active' : ''}
                      onClick={() => setMode(option.id)}
                    >
                      <Icon size={14} strokeWidth={1.8} />
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="search-field field-narrow">
              <Search size={14} strokeWidth={1.8} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search shortcuts…"
                aria-label="Search shortcuts"
                className="input"
              />
            </label>
          </div>
        </div>
      </section>

      {filteredGroups.length > 0 ? (
        <div className="cards equal">
          {filteredGroups.map((group) => (
            <GroupCard key={group.id} group={group} count={group.items.length} />
          ))}
        </div>
      ) : (
        <div className="card empty-state">
          <Search size={24} strokeWidth={1.8} className="muted" />
          <p className="body-sm strong">No shortcuts found</p>
          <p className="muted body-xs">
            Nothing matches “{query.trim()}”. Try “volume”, “Bluetooth” or “brightness”.
          </p>
        </div>
      )}

      <div className="notice">
        <Info size={16} strokeWidth={1.8} className="text-accent" />
        <p className="body-xs no-margin">
          <span className="strong">Tip:</span> the Fn layer itself is remappable. Open{' '}
          <span className="strong">Remap</span> and switch the layer control to{' '}
          <span className="strong">Fn layer</span> over the 2.4 GHz receiver. A few shortcuts depend
          on the keyboard revision; if one does not respond, check the printed legends on your
          keycaps.
        </p>
      </div>
    </div>
  );
};
