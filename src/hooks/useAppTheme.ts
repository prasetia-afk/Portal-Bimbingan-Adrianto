import { useEffect, useState } from 'react';
import type { AppTheme } from '../types/agribusiness';

const STORAGE_KEY = 'agriprof:theme';

const THEME_META_COLORS: Record<AppTheme, string> = {
  botani: '#143628',
  jurnal: '#7C2D12',
  studio: '#0B1210',
};

export function isValidAppTheme(value: string | null): value is AppTheme {
  return value === 'botani' || value === 'jurnal' || value === 'studio';
}

function readInitialTheme(): AppTheme {
  if (typeof window === 'undefined') return 'botani';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isValidAppTheme(saved) ? saved : 'botani';
  } catch {
    return 'botani';
  }
}

export function applyThemeToDocument(theme: AppTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  if (theme === 'studio') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', THEME_META_COLORS[theme]);
  }
}

export function useAppTheme() {
  const [theme, setThemeState] = useState<AppTheme>(readInitialTheme);

  useEffect(() => {
    applyThemeToDocument(theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota errors
    }
  }, [theme]);

  return {
    theme,
    setTheme: setThemeState,
  };
}
