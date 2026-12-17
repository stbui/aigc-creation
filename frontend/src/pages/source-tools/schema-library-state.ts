import { useEffect, useState } from 'react';

/** 模特库收藏 / 最近使用：仅会话内本地状态，不写入账号。 */
const favorites = new Set<string>();
let recent: string[] = [];
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function toggleFavorite(id: string) {
  if (favorites.has(id)) favorites.delete(id);
  else favorites.add(id);
  emit();
}

export function markRecent(id: string) {
  recent = [id, ...recent.filter((item) => item !== id)].slice(0, 8);
  emit();
}

export function useModelPreferences() {
  const [snapshot, setSnapshot] = useState(() => ({ favorites: new Set(favorites), recent: [...recent] }));
  useEffect(() => {
    const listener = () => setSnapshot({ favorites: new Set(favorites), recent: [...recent] });
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return snapshot;
}
