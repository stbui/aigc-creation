import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AI_EDIT_MAX_IMAGES } from './ai-edit-config';
import { SOURCE_IMAGE_ACCEPT, SOURCE_IMAGE_MAX_BYTES } from './constants';
import {
  aiEditMissingSteps,
  aiEditTotalImages,
  aiEditTotalPoints,
  createAiEditState,
  type AiEditState,
} from './ai-edit-logic';
import type { ProModelKey, ProRatio, ProResolution } from './pro-styles';
import type { SourceImage } from './types';

type AiEditErrors = { images?: string };

function isAcceptedImage(file: File) {
  return SOURCE_IMAGE_ACCEPT.split(',').includes(file.type) && file.size <= SOURCE_IMAGE_MAX_BYTES;
}

export function useAiEditState() {
  const [state, setState] = useState<AiEditState>(createAiEditState);
  const stateRef = useRef(state);
  const urls = useRef(new Set<string>());
  const [errors, setErrors] = useState<AiEditErrors>({});
  const [checked, setChecked] = useState(false);

  const commit = useCallback((updater: (previous: AiEditState) => AiEditState) => {
    const next = updater(stateRef.current);
    stateRef.current = next;
    setState(next);
    setChecked(false);
  }, []);

  const revoke = useCallback((url: string) => {
    if (!urls.current.has(url)) return;
    if (typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
    urls.current.delete(url);
  }, []);

  useEffect(() => {
    const owned = urls.current;
    return () => {
      owned.forEach((url) => {
        if (typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
      });
      owned.clear();
    };
  }, []);

  const addImages = useCallback((files: FileList | File[]) => {
    const all = Array.from(files);
    const valid = all.filter(isAcceptedImage);
    const existing = stateRef.current.images;
    const room = Math.max(0, AI_EDIT_MAX_IMAGES - existing.length);
    const accepted = valid.slice(0, room);
    const added: SourceImage[] = accepted.map((file) => {
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      return { id: crypto.randomUUID(), name: file.name, url };
    });
    if (added.length > 0) commit((current) => ({ ...current, images: [...current.images, ...added] }));
    let message: string | undefined;
    if (all.length > valid.length) message = '请选择 10MB 以内的 JPG、PNG 或 WebP 图片';
    else if (valid.length > room) message = `最多添加 ${AI_EDIT_MAX_IMAGES} 张图片，已保留可添加的图片`;
    setErrors((current) => ({ ...current, images: message }));
  }, [commit]);

  const selectSample = useCallback((sample: { id: string; name: string; url: string }) => {
    commit((current) => ({ ...current, images: [{ id: sample.id, name: sample.name, url: sample.url }] }));
    setErrors((current) => ({ ...current, images: undefined }));
  }, [commit]);

  const removeImage = useCallback((id: string) => {
    const removed = stateRef.current.images.find((image) => image.id === id);
    if (removed) revoke(removed.url);
    commit((current) => ({ ...current, images: current.images.filter((image) => image.id !== id) }));
  }, [commit, revoke]);

  const setBrief = useCallback((brief: string) => {
    commit((current) => ({ ...current, brief }));
  }, [commit]);

  const setAspect = useCallback((aspect: ProRatio) => {
    commit((current) => ({ ...current, aspect }));
  }, [commit]);

  const setQuantity = useCallback((quantity: number) => {
    const next = Math.min(10, Math.max(1, Number.isFinite(quantity) ? Math.floor(quantity) : 1));
    commit((current) => ({ ...current, quantity: next }));
  }, [commit]);

  const setModelKey = useCallback((modelKey: ProModelKey) => {
    commit((current) => ({ ...current, modelKey }));
  }, [commit]);

  const setResolution = useCallback((resolution: ProResolution) => {
    commit((current) => ({ ...current, resolution }));
  }, [commit]);

  const reset = useCallback(() => {
    urls.current.forEach((url) => {
      if (typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
    });
    urls.current.clear();
    const next = createAiEditState();
    stateRef.current = next;
    setState(next);
    setErrors({});
    setChecked(false);
  }, []);

  const generate = useCallback(() => {
    const valid = aiEditMissingSteps(stateRef.current).length === 0;
    setChecked(valid);
    // 校验通过也不建单、不调用 API、不展示模拟结果。
    return valid;
  }, []);

  const missingSteps = useMemo(() => aiEditMissingSteps(state), [state]);
  const totalImages = useMemo(() => aiEditTotalImages(state), [state]);
  const totalPoints = useMemo(() => aiEditTotalPoints(state), [state]);

  return {
    state,
    errors,
    checked,
    missingSteps,
    totalImages,
    totalPoints,
    canSubmit: missingSteps.length === 0,
    submitting: false,
    addImages,
    selectSample,
    removeImage,
    setBrief,
    setAspect,
    setQuantity,
    setModelKey,
    setResolution,
    reset,
    generate,
  };
}
