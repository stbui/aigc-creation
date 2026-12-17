import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SOURCE_IMAGE_ACCEPT, SOURCE_IMAGE_MAX_BYTES } from './constants';
import { ID_PHOTO_MAX_QUANTITY, type IdPhotoBackground, type IdPhotoSize } from './id-photo-config';
import {
  createIdPhotoState,
  idPhotoMissingSteps,
  idPhotoTotalPoints,
  type IdPhotoState,
} from './id-photo-logic';

type IdPhotoErrors = { portrait?: string };

function isAcceptedImage(file: File) {
  return SOURCE_IMAGE_ACCEPT.split(',').includes(file.type) && file.size <= SOURCE_IMAGE_MAX_BYTES;
}

export function useIdPhotoState() {
  const [state, setState] = useState<IdPhotoState>(createIdPhotoState);
  const stateRef = useRef(state);
  const urls = useRef(new Set<string>());
  const [errors, setErrors] = useState<IdPhotoErrors>({});
  const [checked, setChecked] = useState(false);

  const commit = useCallback((updater: (previous: IdPhotoState) => IdPhotoState) => {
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

  const addPortrait = useCallback((files: FileList | File[]) => {
    const all = Array.from(files);
    const valid = all.filter(isAcceptedImage);
    if (valid.length === 0) {
      if (all.length > 0) setErrors((previous) => ({ ...previous, portrait: '请选择 10MB 以内的 JPG、PNG 或 WebP 图片' }));
      return;
    }
    const file = valid[0];
    const url = URL.createObjectURL(file);
    urls.current.add(url);
    stateRef.current.portrait.forEach((image) => revoke(image.url));
    commit((current) => ({ ...current, portrait: [{ id: crypto.randomUUID(), name: file.name, url }] }));
    setErrors((current) => ({ ...current, portrait: undefined }));
  }, [commit, revoke]);

  const selectSample = useCallback((sample: { id: string; name: string; url: string }) => {
    stateRef.current.portrait.forEach((image) => revoke(image.url));
    commit((current) => ({ ...current, portrait: [{ id: sample.id, name: sample.name, url: sample.url }] }));
    setErrors((current) => ({ ...current, portrait: undefined }));
  }, [commit, revoke]);

  const removePortrait = useCallback((id: string) => {
    const removed = stateRef.current.portrait.find((image) => image.id === id);
    if (removed) revoke(removed.url);
    commit((current) => ({ ...current, portrait: current.portrait.filter((image) => image.id !== id) }));
  }, [commit, revoke]);

  const setSize = useCallback((size: IdPhotoSize) => {
    commit((current) => ({ ...current, size }));
  }, [commit]);

  const setBg = useCallback((bg: IdPhotoBackground) => {
    commit((current) => ({ ...current, bg }));
  }, [commit]);

  const setExtra = useCallback((extra: string) => {
    commit((current) => ({ ...current, extra }));
  }, [commit]);

  const setQuantity = useCallback((quantity: number) => {
    const next = Math.min(ID_PHOTO_MAX_QUANTITY, Math.max(1, Number.isFinite(quantity) ? Math.floor(quantity) : 1));
    commit((current) => ({ ...current, quantity: next }));
  }, [commit]);

  const reset = useCallback(() => {
    urls.current.forEach((url) => {
      if (typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
    });
    urls.current.clear();
    const next = createIdPhotoState();
    stateRef.current = next;
    setState(next);
    setErrors({});
    setChecked(false);
  }, []);

  const generate = useCallback(() => {
    const valid = idPhotoMissingSteps(stateRef.current).length === 0;
    setChecked(valid);
    // 校验通过也不建单、不调用 API、不展示模拟结果。
    return valid;
  }, []);

  const missingSteps = useMemo(() => idPhotoMissingSteps(state), [state]);
  const totalPoints = useMemo(() => idPhotoTotalPoints(state), [state]);

  return {
    state,
    errors,
    checked,
    missingSteps,
    totalImages: state.quantity,
    totalPoints,
    canSubmit: missingSteps.length === 0,
    submitting: false,
    addPortrait,
    selectSample,
    removePortrait,
    setSize,
    setBg,
    setExtra,
    setQuantity,
    reset,
    generate,
  };
}
