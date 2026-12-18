import { useSyncExternalStore } from 'react';
import { getTheme, subscribeTheme, type Theme } from './theme';

export type KeyboardVariant = 'black-gold' | 'white-black';

export interface KeyboardVariantOption {
  id: KeyboardVariant;
  label: string;
  description: string;
}

export const KEYBOARD_VARIANTS: KeyboardVariantOption[] = [
  {
    id: 'black-gold',
    label: 'Black / Gold',
    description: 'Dark mode. Black case, navy keycaps, gold legends and yellow accent keys.',
  },
  {
    id: 'white-black',
    label: 'White / Black',
    description: 'Light mode. White case, light keycaps and black accent keys.',
  },
];

const variantForTheme = (theme: Theme): KeyboardVariant =>
  theme === 'light' ? 'white-black' : 'black-gold';

export const getKeyboardVariant = (): KeyboardVariant => variantForTheme(getTheme());

export const subscribeKeyboardVariant = subscribeTheme;

export const useKeyboardVariant = (): KeyboardVariant =>
  useSyncExternalStore(
    subscribeKeyboardVariant,
    getKeyboardVariant,
    () => variantForTheme('dark'),
  );
