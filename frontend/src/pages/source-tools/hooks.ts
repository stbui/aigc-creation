import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SourceErrors, SourceImages, SourceToolConfig, SourceValues } from './types';
import { SOURCE_IMAGE_ACCEPT, SOURCE_IMAGE_MAX_BYTES } from './constants';
import { createDefaultValues, validateSourceTool } from './utils';

/** 仅持有本地配置与预览，不导入任何请求、任务或积分模块。 */
export function useSourceToolState(config: SourceToolConfig) {
  const [images, setImages] = useState<SourceImages>({});
  const imagesRef = useRef<SourceImages>({});
  const urls = useRef(new Set<string>());
  const [values, setValues] = useState<SourceValues>(() => createDefaultValues(config));
  const [errors, setErrors] = useState<SourceErrors>({});
  const [checked, setChecked] = useState(false);
  const [submitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'demo' | 'results'>('demo');
  const [resetKey, setResetKey] = useState(0);

  const replaceImages = useCallback((next: SourceImages) => {
    imagesRef.current = next;
    setImages(next);
  }, []);

  const revoke = useCallback((url: string) => {
    URL.revokeObjectURL(url);
    urls.current.delete(url);
  }, []);

  useEffect(() => {
    const owned = urls.current;
    return () => {
      owned.forEach((url) => URL.revokeObjectURL(url));
      owned.clear();
    };
  }, []);

  const addFiles = useCallback((slotId: string, files: FileList | File[]) => {
    const slot = config.uploads.find((item) => item.id === slotId);
    if (!slot) return;
    const all = Array.from(files);
    const valid = all.filter((file) => SOURCE_IMAGE_ACCEPT.split(',').includes(file.type) && file.size <= SOURCE_IMAGE_MAX_BYTES);
    const existing = imagesRef.current[slotId] ?? [];
    const replacing = (slot.max ?? 1) === 1;
    const room = replacing ? 1 : Math.max(0, (slot.max ?? 1) - existing.length);
    const next = valid.slice(0, room).map((file) => {
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      return { id: crypto.randomUUID(), name: file.name, url };
    });
    if (next.length) {
      if (replacing) existing.forEach((image) => revoke(image.url));
      replaceImages({ ...imagesRef.current, [slotId]: [...(replacing ? [] : existing), ...next] });
    }
    const message = valid.length !== all.length ? '请选择 10MB 以内的 JPG、PNG 或 WebP 图片'
      : valid.length > room ? `最多添加 ${slot.max ?? 1} 张图片，已保留可添加的图片` : null;
    setErrors(message ? { [`upload-${slotId}`]: message } : {});
    setChecked(false);
  }, [config.uploads, replaceImages, revoke]);

  const removeImage = useCallback((slotId: string, id: string) => {
    const list = imagesRef.current[slotId] ?? [];
    const removed = list.find((image) => image.id === id);
    if (removed) revoke(removed.url);
    replaceImages({ ...imagesRef.current, [slotId]: list.filter((image) => image.id !== id) });
    setChecked(false);
  }, [replaceImages, revoke]);

  const moveImage = useCallback((slotId: string, id: string, direction: -1 | 1) => {
    const list = [...(imagesRef.current[slotId] ?? [])];
    const from = list.findIndex((image) => image.id === id);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= list.length) return;
    [list[from], list[to]] = [list[to], list[from]];
    replaceImages({ ...imagesRef.current, [slotId]: list });
    setChecked(false);
  }, [replaceImages]);

  const setValue = useCallback((id: string, value: SourceValues[string]) => {
    setValues((previous) => {
      if (id === 'quickPlay' && value !== '自定义') {
        return { ...previous, [id]: value, brief: String(value).replace('（2+）', '') };
      }
      return { ...previous, [id]: value };
    });
    setErrors({});
    setChecked(false);
  }, []);

  const reset = useCallback(() => {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current.clear();
    replaceImages({});
    setValues(createDefaultValues(config));
    setErrors({});
    setChecked(false);
    setResetKey((key) => key + 1);
  }, [config, replaceImages]);

  const generate = useCallback(() => {
    const validationErrors = validateSourceTool(config, imagesRef.current, values);
    setErrors(validationErrors);
    const valid = Object.keys(validationErrors).length === 0;
    setChecked(valid);
    // 校验通过也不建单、不调用 API、不展示模拟结果。
    return valid;
  }, [config, values]);

  const canSubmit = useMemo(
    () => Object.keys(errors).length === 0 && Object.keys(validateSourceTool(config, images, values)).length === 0,
    [config, errors, images, values],
  );

  return { images, values, errors, checked, canSubmit, submitting, activeTab, resetKey, setActiveTab, addFiles, removeImage, moveImage, setValue, reset, generate };
}
