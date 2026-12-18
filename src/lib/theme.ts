import { useSyncExternalStore } from 'react';

export type Theme = 'dark' | 'light';

const STORAGE_KEY = 'openaula-theme';
const DEFAULT_THEME: Theme = 'dark';

const readTheme = (): Theme => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    /* localStorage can be unavailable */
  }
  if (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light') {
    return 'light';
  }
  return DEFAULT_THEME;
};

let currentTheme: Theme = typeof window === 'undefined' ? DEFAULT_THEME : readTheme();

const listeners = new Set<() => void>();

const emit = () => {
  listeners.forEach((listener) => listener());
};

export const getTheme = (): Theme => currentTheme;

export const setTheme = (theme: Theme) => {
  if (theme !== currentTheme) {
    currentTheme = theme;
    emit();
  }
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', theme === 'light' ? '#f3f4f7' : '#0c0d10');
    }
  }
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* ignore */
  }
};

export const toggleTheme = () => {
  setTheme(currentTheme === 'dark' ? 'light' : 'dark');
};

export const subscribeTheme = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useTheme = (): Theme =>
  useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);
