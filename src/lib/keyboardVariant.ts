import { useSyncExternalStore } from 'react';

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
    description: 'Black case, navy keycaps, gold legends and yellow accent keys.',
  },
  {
    id: 'white-black',
    label: 'White / Black',
    description: 'White case, light keycaps and black accent keys.',
  },
];

const STORAGE_KEY = 'openaula-keyboard-variant';
const DEFAULT_VARIANT: KeyboardVariant = 'black-gold';

const isVariant = (value: unknown): value is KeyboardVariant =>
  value === 'black-gold' || value === 'white-black';

const readVariant = (): KeyboardVariant => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isVariant(stored)) return stored;
  } catch {
    /* localStorage can be unavailable */
  }
  return DEFAULT_VARIANT;
};

let currentVariant: KeyboardVariant =
  typeof window === 'undefined' ? DEFAULT_VARIANT : readVariant();

const listeners = new Set<() => void>();

const emit = () => {
  listeners.forEach((listener) => listener());
};

export const getKeyboardVariant = (): KeyboardVariant => currentVariant;

export const setKeyboardVariant = (variant: KeyboardVariant) => {
  if (variant === currentVariant) return;
  currentVariant = variant;
  try {
    localStorage.setItem(STORAGE_KEY, variant);
  } catch {
    /* ignore */
  }
  emit();
};

export const subscribeKeyboardVariant = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useKeyboardVariant = (): KeyboardVariant =>
  useSyncExternalStore(
    subscribeKeyboardVariant,
    getKeyboardVariant,
    () => DEFAULT_VARIANT,
  );
