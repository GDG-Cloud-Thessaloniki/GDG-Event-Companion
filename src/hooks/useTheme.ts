import { useEffect, useState } from 'react';
import { getNamespacedKey } from '../utils/storage';

export type ThemeMode = 'light' | 'dark';

export function useTheme(eventId?: string) {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
      return 'dark';
    }
    return 'light';
  });

  useEffect(() => {
    if (!eventId) return;
    try {
      const namespaced = localStorage.getItem(getNamespacedKey(eventId, 'theme'));
      if (namespaced === 'dark' || namespaced === 'light') {
        setTheme(namespaced);
      }
    } catch {
      // Ignore storage errors
    }
  }, [eventId]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#121212' : '#F0F0F0');
    }

    try {
      localStorage.setItem('gdg_companion_theme_last', theme);
      if (eventId) {
        localStorage.setItem(getNamespacedKey(eventId, 'theme'), theme);
      }
    } catch {
      // Ignore storage errors
    }
  }, [theme, eventId]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return { theme, toggleTheme };
}
