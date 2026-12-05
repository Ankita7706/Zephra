import { useCallback, useEffect, useState } from 'react';

const KEY = 'zephra_theme';
/** Dark mode is an inversion filter on the app root (see styles/index.css); images, video and canvases are re-inverted. */
export function applyTheme(theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
}
export default function useTheme() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(KEY) || 'light';
    } catch {
      return 'light';
    }
  });
  useEffect(() => {
    applyTheme(theme);
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      /* private mode */
    }
  }, [theme]);
  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  return { theme, setTheme, toggle };
}
