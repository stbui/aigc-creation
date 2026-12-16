import { useCallback, useEffect, useState } from 'react';

type ThemePreference = 'light' | 'dark' | 'system';
type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'tapnow_theme';
const DEFAULT_VERSION_KEY = 'tapnow_theme_default_version';
const DEFAULT_VERSION = 'system-default-20261121';
const CHANGE_EVENT = 'gh-app-theme-change';
const RESOLVED_COOKIE = 'tapnow_theme_resolved';

function readPreference(): ThemePreference {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === 'dark' || value === 'light' || value === 'system' ? value : 'system';
  } catch {
    return 'system';
  }
}

function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference === 'dark' || preference === 'light') return preference;
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function writePreference(preference: ThemePreference, theme: ResolvedTheme) {
  try {
    window.localStorage.setItem(STORAGE_KEY, preference);
    window.localStorage.setItem(DEFAULT_VERSION_KEY, DEFAULT_VERSION);
  } catch {
    /* ignore */
  }
  try {
    document.cookie = `${RESOLVED_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { preference, theme } }));
}

/**
 * 与目标站点 `/design` 共用的应用主题：
 * - 偏好存 localStorage `tapnow_theme`（light / dark / system）
 * - 实际值写 html[data-app-theme] 与 color-scheme
 * - 站点是整页应用，本地是 SPA，离开页面时恢复进入前的 html 属性，避免污染其他页面。
 */
export function useDesignTheme() {
  const [preference, setPreference] = useState<ThemePreference>(() => readPreference());
  const [theme, setTheme] = useState<ResolvedTheme>(() => resolveTheme(readPreference()));

  useEffect(() => {
    const root = document.documentElement;
    const previousTheme = root.dataset.appTheme;
    const previousColorScheme = root.style.colorScheme;
    root.dataset.appTheme = theme;
    root.style.colorScheme = theme;
    return () => {
      if (previousTheme === undefined) delete root.dataset.appTheme;
      else root.dataset.appTheme = previousTheme;
      root.style.colorScheme = previousColorScheme;
    };
  }, [theme]);

  useEffect(() => {
    const sync = () => {
      const nextPreference = readPreference();
      setPreference(nextPreference);
      setTheme(resolveTheme(nextPreference));
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) sync();
    };
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onMedia = () => {
      if (readPreference() === 'system') setTheme(resolveTheme('system'));
    };
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener('storage', onStorage);
    media.addEventListener?.('change', onMedia);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener('storage', onStorage);
      media.removeEventListener?.('change', onMedia);
    };
  }, []);

  const setAppTheme = useCallback((next: ThemePreference) => {
    const resolved = resolveTheme(next);
    setPreference(next);
    setTheme(resolved);
    writePreference(next, resolved);
  }, []);

  const toggleAppTheme = useCallback(() => {
    const current = resolveTheme(readPreference());
    const next: ThemePreference = current === 'dark' ? 'light' : 'dark';
    setAppearance(next);
    function setAppearance(value: ThemePreference) {
      const resolved = resolveTheme(value);
      setPreference(value);
      setTheme(resolved);
      writePreference(value, resolved);
    }
  }, []);

  return { theme, preference, setAppTheme, toggleAppTheme };
}
