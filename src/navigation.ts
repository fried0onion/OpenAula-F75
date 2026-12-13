import {
  ArchiveRestore,
  Command,
  KeyRound,
  LayoutDashboard,
  Music,
  Palette,
  Settings,
  Sun,
  Terminal,
  Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type TabId =
  | 'overview'
  | 'lighting'
  | 'perKey'
  | 'macros'
  | 'remap'
  | 'music'
  | 'shortcuts'
  | 'backup'
  | 'diagnostics'
  | 'settings';

export interface NavItem {
  id: TabId;
  label: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    title: 'Overview',
    subtitle: 'Device status, live input and hardware summary.',
    icon: LayoutDashboard,
  },
  {
    id: 'lighting',
    label: 'Lighting',
    title: 'Lighting',
    subtitle: 'Pick an effect. Changes apply to the keyboard right away.',
    icon: Sun,
  },
  {
    id: 'perKey',
    label: 'Per-Key',
    title: 'Per-key RGB',
    subtitle: 'Paint keys and send a static colour map to the keyboard.',
    icon: Palette,
  },
  {
    id: 'macros',
    label: 'Macros',
    title: 'Macros',
    subtitle: 'Not available in this release — see Remap for combos.',
    icon: Zap,
  },
  {
    id: 'remap',
    label: 'Remap',
    title: 'Remap',
    subtitle: 'Click a key on the board, then choose what it should do.',
    icon: KeyRound,
  },
  {
    id: 'music',
    label: 'Music',
    title: 'Music',
    subtitle: 'Software-driven lighting frames streamed over USB.',
    icon: Music,
  },
  {
    id: 'shortcuts',
    label: 'Shortcuts',
    title: 'Shortcuts',
    subtitle: 'Firmware Fn shortcuts by OS mode.',
    icon: Command,
  },
  {
    id: 'backup',
    label: 'Backup & Recovery',
    title: 'Backup and Recovery',
    subtitle: 'Capture, restore and compare the key matrix.',
    icon: ArchiveRestore,
  },
  {
    id: 'diagnostics',
    label: 'Diagnostics',
    title: 'Diagnostics',
    subtitle: 'Controller log and opt-in diagnostic capture.',
    icon: Terminal,
  },
  {
    id: 'settings',
    label: 'Settings',
    title: 'Settings',
    subtitle: 'Sleep timer, Windows key lock, knob mode and appearance.',
    icon: Settings,
  },
];

export const NAV_BY_ID = Object.fromEntries(
  NAV_ITEMS.map((item) => [item.id, item]),
) as Record<TabId, NavItem>;

export const isTabId = (value: string | null | undefined): value is TabId =>
  Boolean(value) && NAV_ITEMS.some((item) => item.id === value);
