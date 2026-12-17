import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SOURCE_IMAGE_ACCEPT, SOURCE_IMAGE_MAX_BYTES } from './constants';
import { uploadLimit, allSchemaFields, updatePoseOptions, applyCascadeReset, applyRatioPreset, createSchemaValues, schemaMissingSteps, validateSchema } from './schema-logic';
import { addSessionAssets } from './schema-assets';
import type {
  SchemaErrors,
  SchemaImage,
  SchemaImages,
  SchemaTool,
  SchemaValue,
  SchemaValues,
} from './schema-types';

export function isAcceptedImage(file: File) {
  return SOURCE_IMAGE_ACCEPT.split(',').includes(file.type) && file.size <= SOURCE_IMAGE_MAX_BYTES;
}

/** 本地配置状态：只持有值、图片预览与校验结果，不调用接口、不建单。 */
export function useSchemaToolState(tool: SchemaTool) {
  const [values, setValues] = useState<SchemaValues>(() => createSchemaValues(tool));
  const valuesRef = useRef(values);
  const [images, setImages] = useState<SchemaImages>({});
  const imagesRef = useRef<SchemaImages>({});
  const ownedUrls = useRef(new Set<string>());
  const [errors, setErrors] = useState<SchemaErrors>({});
  const [checked, setChecked] = useState(false);

  const commitValues = useCallback((next: SchemaValues) => {
    valuesRef.current = next;
    setValues(next);
    setChecked(false);
  }, []);

  const commitImages = useCallback((next: SchemaImages) => {
    imagesRef.current = next;
    setImages(next);
    setChecked(false);
  }, []);

  const revoke = useCallback((url: string) => {
    if (!ownedUrls.current.has(url)) return;
    if (typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
    ownedUrls.current.delete(url);
  }, []);

  useEffect(() => () => {
    ownedUrls.current.forEach((url) => {
      if (typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
    });
    ownedUrls.current.clear();
  }, []);

  const clearSlotError = useCallback((slotId: string) => {
    setErrors((current) => {
      const key = `upload-${slotId}`;
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }, []);

  const setValue = useCallback((id: string, value: SchemaValue) => {
    const field = allSchemaFields(tool).find((item) => item.id === id);
    const withCascade = field ? applyCascadeReset(tool, valuesRef.current, field, value) : { ...valuesRef.current, [id]: value };
    const next = field ? applyRatioPreset(tool, withCascade, field, value) : withCascade;
    commitValues(field ? updatePoseOptions(tool, next, field) : next);
    setErrors((current) => {
      if (!(id in current)) return current;
      const next = { ...current };
      delete next[id];
      return next;
    });
  }, [commitValues, tool]);

  const addFiles = useCallback((slotId: string, files: FileList | File[], saved?: { id: string; name: string }) => {
    const slot = tool.uploads.find((item) => item.id === slotId);
    if (!slot) return;
    const all = Array.from(files);
    const valid = all.filter(isAcceptedImage);
    const existing = imagesRef.current[slotId] ?? [];
    if (saved && existing.some(image => image.id === saved.id)) return;
    const replacing = slot.max === 1;
    const limit = uploadLimit(tool, slot, valuesRef.current);
    const room = replacing ? 1 : Math.max(0, limit - existing.length);
    const accepted = valid.slice(0, room);
    if (accepted.length) addSessionAssets(accepted);
    const added: SchemaImage[] = accepted.map((file) => {
      const url = URL.createObjectURL(file);
      ownedUrls.current.add(url);
      return { id: saved?.id ?? crypto.randomUUID(), name: saved?.name ?? file.name, url };
    });
    if (added.length) {
      if (replacing) existing.forEach((image) => revoke(image.url));
      commitImages({ ...imagesRef.current, [slotId]: [...(replacing ? [] : existing), ...added] });
    }
    const error = valid.length !== all.length
      ? '请选择 10MB 以内的 JPG、PNG 或 WebP 图片'
      : valid.length > room && tool.slug !== 'shoe-tryon' ? `最多添加 ${limit} 张${slot.label}，已保留可添加的图片` : undefined;
    setErrors((current) => {
      const next = { ...current };
      if (error) next[`upload-${slotId}`] = error;
      else delete next[`upload-${slotId}`];
      return next;
    });
  }, [commitImages, revoke, tool]);

  const addSample = useCallback((slotId: string, sample: { name: string; url: string }) => {
    const slot = tool.uploads.find((item) => item.id === slotId);
    if (!slot) return;
    const existing = imagesRef.current[slotId] ?? [];
    if (existing.some((entry) => entry.url === sample.url)) return;
    const limit = uploadLimit(tool, slot, valuesRef.current);
    if (slot.max > 1 && existing.length >= limit) {
      setErrors((current) => ({ ...current, [`upload-${slotId}`]: `最多添加 ${limit} 张，请先移除图片` }));
      return;
    }
    if (slot.max === 1) existing.forEach((image) => revoke(image.url));
    const image: SchemaImage = { id: crypto.randomUUID(), name: sample.name, url: sample.url, sample: true };
    commitImages({ ...imagesRef.current, [slotId]: slot.max === 1 ? [image] : [...existing, image] });
    clearSlotError(slotId);
  }, [clearSlotError, commitImages, revoke, tool]);

  /** 从静态模特库 / 人脸库选用（远程 URL，不占本地预览对象）。 */
  const selectLibraryImage = useCallback((slotId: string, item: { id: string; name: string; url: string }) => {
    const slot = tool.uploads.find((entry) => entry.id === slotId);
    if (!slot) return;
    const existing = imagesRef.current[slotId] ?? [];
    if (existing.some((entry) => entry.url === item.url)) return;
    if (slot.max > 1 && existing.length >= slot.max) {
      setErrors((current) => ({ ...current, [`upload-${slotId}`]: `最多添加 ${slot.max} 张，请先移除图片` }));
      return;
    }
    if (slot.max === 1) existing.forEach((image) => revoke(image.url));
    const image: SchemaImage = { id: `library-${slotId}-${item.id}`, name: item.name, url: item.url, sample: true };
    commitImages({ ...imagesRef.current, [slotId]: slot.max === 1 ? [image] : [...existing, image] });
    clearSlotError(slotId);
  }, [clearSlotError, commitImages, revoke, tool]);

  const removeImage = useCallback((slotId: string, id: string) => {
    const list = imagesRef.current[slotId] ?? [];
    const removed = list.find((image) => image.id === id);
    if (removed) revoke(removed.url);
    clearSlotError(slotId);
    commitImages({ ...imagesRef.current, [slotId]: list.filter((image) => image.id !== id) });
  }, [clearSlotError, commitImages, revoke]);

  const moveImage = useCallback((slotId: string, id: string, direction: -1 | 1) => {
    const list = [...(imagesRef.current[slotId] ?? [])];
    const from = list.findIndex((image) => image.id === id);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= list.length) return;
    [list[from], list[to]] = [list[to], list[from]];
    commitImages({ ...imagesRef.current, [slotId]: list });
  }, [commitImages]);

  const reset = useCallback(() => {
    Object.values(imagesRef.current).flat().forEach((image) => revoke(image.url));
    commitImages({});
    commitValues(createSchemaValues(tool));
    setErrors({});
    setChecked(false);
  }, [commitImages, commitValues, revoke, tool]);

  const missingSteps = useMemo(
    () => schemaMissingSteps(tool, images, values),
    [images, tool, values],
  );

  const clearError = useCallback((key: string) => {
    setErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }, []);

  const generate = useCallback(() => {
    const validation = validateSchema(tool, imagesRef.current, valuesRef.current);
    setErrors(validation);
    const valid = Object.keys(validation).length === 0;
    setChecked(valid);
    // 校验通过也不建单、不调用 API、不展示模拟结果。
    return valid;
  }, [tool]);

  const canSubmit = missingSteps.length === 0;

  return {
    values, images, errors, checked, canSubmit, missingSteps, submitting: false,
    setValue, addFiles, addSample, selectLibraryImage, removeImage, moveImage, reset, generate, clearError,
  };
}
