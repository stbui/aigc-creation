import { useCallback, useEffect, useSyncExternalStore } from 'react';

type ThemePreference = 'light' | 'dark' | 'system';
type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'tapnow_theme';
const DEFAULT_VERSION_KEY = 'tapnow_theme_default_version';
const DEFAULT_VERSION = 'system-default-20261121';
const CHANGE_EVENT = 'gh-app-theme-change';
const RESOLVED_COOKIE = 'tapnow_theme_resolved';
const DARK_QUERY = '(prefers-color-scheme: dark)';

function readPreference(): ThemePreference {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === 'dark' || value === 'light' ? value : 'system';
  } catch {
    return 'system';
  }
}

function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference !== 'system') return preference;
  try {
    return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
  } catch {
    return 'dark';
  }
}

function currentTheme() {
  return resolveTheme(readPreference());
}

function writeCookie(theme: ResolvedTheme) {
  try {
    document.cookie = `${RESOLVED_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    // 禁用 Cookie 不影响当前页面。
  }
}

function setAppTheme(preference: ThemePreference) {
  const theme = resolveTheme(preference);
  try {
    window.localStorage.setItem(STORAGE_KEY, preference);
    window.localStorage.setItem(DEFAULT_VERSION_KEY, DEFAULT_VERSION);
    writeCookie(theme);
  } catch {
    // 与原页一致，无法持久化时仍通知当前窗口。
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { preference, theme } }));
}

function subscribe(sync: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === DEFAULT_VERSION_KEY || event.key === null) sync();
  };
  const onMedia = () => {
    if (readPreference() === 'system') sync();
  };
  const media = window.matchMedia?.(DARK_QUERY);
  if (media?.addEventListener) media.addEventListener('change', onMedia);
  else media?.addListener(onMedia);
  window.addEventListener(CHANGE_EVENT, sync);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, sync);
    window.removeEventListener('storage', onStorage);
    if (media?.removeEventListener) media.removeEventListener('change', onMedia);
    else media?.removeListener(onMedia);
  };
}

export function useDesignTheme() {
  const preference = useSyncExternalStore(subscribe, readPreference, () => 'system' as const);
  const theme = useSyncExternalStore(subscribe, currentTheme, () => 'dark' as const);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(DEFAULT_VERSION_KEY) !== DEFAULT_VERSION) setAppTheme('system');
    } catch {
      // 未开放存储时直接跟随系统。
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const previousTheme = root.dataset.appTheme;
    const previousColorScheme = root.style.colorScheme;
    root.dataset.appTheme = theme;
    root.style.colorScheme = theme;
    writeCookie(theme);
    // 本地为 SPA，离开工作室后恢复外壳主题。
    return () => {
      if (previousTheme === undefined) delete root.dataset.appTheme;
      else root.dataset.appTheme = previousTheme;
      root.style.colorScheme = previousColorScheme;
    };
  }, [theme]);

  const toggleAppTheme = useCallback(() => {
    setAppTheme(currentTheme() === 'dark' ? 'light' : 'dark');
  }, []);
  return { theme, preference, setAppTheme, toggleAppTheme };
}
