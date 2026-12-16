import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SOURCE_IMAGE_ACCEPT, SOURCE_IMAGE_MAX_BYTES } from './constants';
import { PRO_MAX_REFS, type ProModelKey, type ProRatio, type ProResolution } from './pro-styles';
import {
  createProfilePhotoState,
  profileMissingSteps,
  profileTotalImages,
  profileTotalPoints,
  toggleProfileValue,
  type ProfilePhotoState,
} from './profile-photo-logic';
import type { SourceImage } from './types';

type ProfilePhotoErrors = { portrait?: string; refs?: string };

function isAcceptedImage(file: File) {
  return SOURCE_IMAGE_ACCEPT.split(',').includes(file.type) && file.size <= SOURCE_IMAGE_MAX_BYTES;
}

export function useProfilePhotoState() {
  const [state, setState] = useState<ProfilePhotoState>(createProfilePhotoState);
  const stateRef = useRef(state);
  const urls = useRef(new Set<string>());
  const [errors, setErrors] = useState<ProfilePhotoErrors>({});
  const [checked, setChecked] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);

  const commit = useCallback((updater: (previous: ProfilePhotoState) => ProfilePhotoState) => {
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
    const previous = stateRef.current.portrait;
    previous.forEach((image) => revoke(image.url));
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

  const addRefs = useCallback((files: FileList | File[]) => {
    const all = Array.from(files);
    const valid = all.filter(isAcceptedImage);
    const existing = stateRef.current.refs;
    const room = Math.max(0, PRO_MAX_REFS - existing.length);
    const accepted = valid.slice(0, room);
    const added: SourceImage[] = accepted.map((file) => {
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      return { id: crypto.randomUUID(), name: file.name, url };
    });
    if (added.length > 0) {
      commit((current) => ({ ...current, refs: [...current.refs, ...added] }));
    }
    let message: string | undefined;
    if (all.length > valid.length) message = '请选择 10MB 以内的 JPG、PNG 或 WebP 图片';
    else if (valid.length > room) message = `最多添加 ${PRO_MAX_REFS} 张参考图，已保留可添加的图片`;
    setErrors((current) => ({ ...current, refs: message }));
  }, [commit]);

  const removeRef = useCallback((id: string) => {
    const removed = stateRef.current.refs.find((image) => image.id === id);
    if (removed) revoke(removed.url);
    commit((current) => ({ ...current, refs: current.refs.filter((image) => image.id !== id) }));
  }, [commit, revoke]);

  const setStyles = useCallback((styles: string[]) => {
    commit((current) => ({ ...current, styles }));
  }, [commit]);

  const toggleStyle = useCallback((value: string) => {
    commit((current) => ({ ...current, styles: toggleProfileValue(current.styles, value) }));
  }, [commit]);

  const toggleFrame = useCallback((value: string) => {
    commit((current) => ({ ...current, frames: toggleProfileValue(current.frames, value) }));
  }, [commit]);

  const toggleBg = useCallback((value: string) => {
    commit((current) => ({ ...current, bgs: toggleProfileValue(current.bgs, value) }));
  }, [commit]);

  const setExtra = useCallback((extra: string) => {
    commit((current) => ({ ...current, extra }));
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
    const next = createProfilePhotoState();
    stateRef.current = next;
    setState(next);
    setErrors({});
    setChecked(false);
    setLibraryOpen(false);
  }, []);

  const generate = useCallback(() => {
    const valid = profileMissingSteps(stateRef.current).length === 0;
    setChecked(valid);
    // 校验通过也不建单、不调用 API、不展示模拟结果。
    return valid;
  }, []);

  const missingSteps = useMemo(() => profileMissingSteps(state), [state]);
  const totalImages = useMemo(() => profileTotalImages(state), [state]);
  const totalPoints = useMemo(() => profileTotalPoints(state), [state]);

  return {
    state,
    errors,
    checked,
    libraryOpen,
    missingSteps,
    totalImages,
    totalPoints,
    canSubmit: missingSteps.length === 0,
    submitting: false,
    setLibraryOpen,
    addPortrait,
    selectSample,
    removePortrait,
    addRefs,
    removeRef,
    setStyles,
    toggleStyle,
    toggleFrame,
    toggleBg,
    setExtra,
    setAspect,
    setQuantity,
    setModelKey,
    setResolution,
    reset,
    generate,
  };
}
