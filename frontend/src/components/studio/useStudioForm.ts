import { useCallback, useEffect, useRef, useState } from 'react';

import {
  createInitialValues,
  releaseStudioImages,
  toStudioImage,
  validateUploadFiles,
} from './logic';
import type { StudioImage, StudioSection, StudioValue, StudioValues } from './types';

export interface StudioFormApi {
  values: StudioValues;
  setValue: (name: string, value: StudioValue) => void;
  /** 追加本地预览图；返回被拒绝文件的说明，空数组表示全部加入 */
  addFiles: (name: string, files: File[], max: number) => string[];
  removeImage: (name: string, id: string) => void;
  /** 恢复 schema 默认值，并释放已生成的本地预览 URL */
  reset: () => void;
}

function imagesOf(value: StudioValue | undefined): StudioImage[] {
  return Array.isArray(value) ? (value as StudioImage[]) : [];
}

/**
 * 创作表单状态。
 *
 * 上传只生成本地 object URL 供预览 —— 后端未接入，图片不会离开浏览器，
 * 页面也不会凭空出现「已上传到素材库」的假象。
 */
export function useStudioForm(sections: StudioSection[]): StudioFormApi {
  const [values, setValues] = useState<StudioValues>(() => createInitialValues(sections));
  const valuesRef = useRef(values);
  valuesRef.current = values;

  useEffect(
    () => () => {
      for (const value of Object.values(valuesRef.current)) {
        releaseStudioImages(imagesOf(value));
      }
    },
    [],
  );

  const setValue = useCallback((name: string, value: StudioValue) => {
    setValues((previous) => ({ ...previous, [name]: value }));
  }, []);

  const addFiles = useCallback((name: string, files: File[], max: number): string[] => {
    const current = imagesOf(valuesRef.current[name]);
    const { accepted, errors } = validateUploadFiles(files, {
      existing: current.length,
      max,
    });
    if (accepted.length > 0) {
      const next = [...current, ...accepted.map(toStudioImage)];
      setValues((previous) => ({ ...previous, [name]: next }));
    }
    return errors;
  }, []);

  const removeImage = useCallback((name: string, id: string) => {
    const current = imagesOf(valuesRef.current[name]);
    const target = current.find((image) => image.id === id);
    if (target) releaseStudioImages([target]);
    setValues((previous) => ({
      ...previous,
      [name]: current.filter((image) => image.id !== id),
    }));
  }, []);

  const reset = useCallback(() => {
    for (const value of Object.values(valuesRef.current)) {
      releaseStudioImages(imagesOf(value));
    }
    setValues(createInitialValues(sections));
  }, [sections]);

  return { values, setValue, addFiles, removeImage, reset };
}
