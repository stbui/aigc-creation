import { useEffect, useState } from 'react';

/** 会话内素材库：上传后的图片转 dataURL，供「从素材库导入」复用，不落库、不走接口。 */
export interface SessionAsset {
  id: string;
  name: string;
  url: string;
  createdAt: number;
}

const assets: SessionAsset[] = [];
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function addSessionAssets(files: File[]) {
  for (const file of files) {
    if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) continue;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      if (assets.some((asset) => asset.url === reader.result)) return;
      assets.unshift({
        id: `session-${Date.now()}-${assets.length}`,
        name: file.name,
        url: reader.result,
        createdAt: Date.now(),
      });
      if (assets.length > 24) assets.length = 24;
      emit();
    };
    reader.readAsDataURL(file);
  }
}

export function useSessionAssets(): SessionAsset[] {
  const [snapshot, setSnapshot] = useState<SessionAsset[]>(() => [...assets]);
  useEffect(() => {
    const listener = () => setSnapshot([...assets]);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return snapshot;
}
