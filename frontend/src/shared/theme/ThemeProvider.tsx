import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { ThemeContext, type Theme } from '@/shared/theme/theme-context';

const STORAGE_KEY = 'theme'; // also read by public/theme-init.js before first paint
const THEME_COLOR: Record<Theme, string> = { light: '#ffffff', dark: '#141215' };

const readInitialTheme = (): Theme =>
  document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document
    .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
    .forEach((meta) => meta.setAttribute('content', THEME_COLOR[theme]));
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Light/dark theme. Defaults to the OS setting until the user picks one (then persisted).
 * Switching runs a circular reveal from the toggle via the View Transitions API,
 * falling back to an instant switch (old browsers / reduced motion).
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(readInitialTheme);

  // Follow OS changes only while the user hasn't chosen explicitly.
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => {
      if (localStorage.getItem(STORAGE_KEY)) return;
      const next: Theme = event.matches ? 'dark' : 'light';
      applyTheme(next);
      setTheme(next);
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const toggleTheme = useCallback<(origin?: { x: number; y: number }) => void>(
    (origin) => {
      const next: Theme = theme === 'dark' ? 'light' : 'dark';
      const commit = () => {
        // flushSync: the DOM must be in its final state when the transition snapshots it.
        flushSync(() => setTheme(next));
        applyTheme(next);
        try {
          localStorage.setItem(STORAGE_KEY, next);
        } catch {
          /* private mode: theme still applies for this visit */
        }
      };

      if (!document.startViewTransition || prefersReducedMotion()) {
        commit();
        return;
      }

      const x = origin?.x ?? window.innerWidth / 2;
      const y = origin?.y ?? window.innerHeight / 2;
      // Radius that reaches the farthest corner from the origin.
      const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      const root = document.documentElement.style;
      root.setProperty('--reveal-x', `${x}px`);
      root.setProperty('--reveal-y', `${y}px`);
      root.setProperty('--reveal-r', `${r}px`);
      document.startViewTransition(commit);
    },
    [theme],
  );

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
