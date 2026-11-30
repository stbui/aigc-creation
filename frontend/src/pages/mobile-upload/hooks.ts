/**
 * 手机上传页面的 hooks —— 目录内文件的唯一 hooks 入口。
 *
 * 视觉保持手机端独立皮肤；选图输入 / 打开 / 清空 value 复用共享 UI hook，
 * 选图 / 压缩 / 排序 / 回传状态直接定义在下方。
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { mobileUploadApi } from './api';
import { MAX_EDGE, MAX_FILES, MAX_TOTAL_BYTES, MAX_TOTAL_MB, type Phase, type Picked } from './constants';
import { compressImage } from './utils';
import { useUploadLimits } from '../../context/UploadLimitsContext';

/** 路由级 SEO 元信息 */
export { useDocumentMeta } from '../../hooks/useDocumentMeta';
/** 隐藏 input / 打开 / 清空 value 的共享上传逻辑 */
export { useImageUploadArea } from '../../ui';

/** 失败时回收本批已创建的预览 URL，避免中断后遗留 objectURL。 */
function revokePickedUrls(items: Picked[]): void {
  for (const item of items) URL.revokeObjectURL(item.url);
}

/**
 * 手机端选图与回传。
 *
 * 选图逐张压缩（失败回退原图），并对张数、单张体积与整批体积做三重校验；
 * 已进入 picked 的 objectURL 只在移除或真正卸载时释放；失败批次的临时 URL
 * 在失败出口立即回收，避免循环中途退出后遗留（按 picked 统一释放会把仍被
 * 引用的预览撤销成破图）。
 */
export function useMobileUpload(sessionId: string, token: string) {
  const { allowedLabel, isSupportedImageFile, validateImageFile } = useUploadLimits();
  const [picked, setPicked] = useState<Picked[]>([]);
  const [phase, setPhase] = useState<Phase>('pick');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  /** 当前列表的同步镜像：分两批选图时避免读到陈旧的 picked.length */
  const pickedRef = useRef<Picked[]>([]);

  useEffect(() => {
    pickedRef.current = picked;
  }, [picked]);

  /*
   * 只在**真正卸载**时释放 objectURL。
   *
   * 之前依赖 [picked]，每次新增/删除/排序都会先执行 cleanup，把上一轮
   * 所有 URL 撤销 —— 但旧条目仍留在新数组里继续被 <img> 引用，
   * 添加第二批图片后前面的预览就会变成破图。
   */
  useEffect(
    () => () => {
      for (const item of pickedRef.current) URL.revokeObjectURL(item.url);
    },
    [],
  );

  /** 选择图片 (可多选) */
  const addFiles = useCallback(async (list: FileList | File[] | null) => {
    if (!list) return;
    const picked = Array.from(list);
    const files = picked.filter(isSupportedImageFile);
    if (!files.length) {
      setError(`请选择图片文件（${allowedLabel}）`);
      return;
    }
    const remaining = MAX_FILES - pickedRef.current.length;
    if (remaining <= 0) {
      setError(`最多上传 ${MAX_FILES} 张，请先移除部分图片`);
      return;
    }
    if (files.length > remaining) {
      setError(`最多上传 ${MAX_FILES} 张，本次还可添加 ${remaining} 张`);
      return;
    }
    setError(null);
    setNotice(null);
    if (files.length < picked.length) {
      setNotice(`已忽略 ${picked.length - files.length} 个非图片文件`);
    }

    // 逐张压缩 (线上实拍: 「图片已自动压缩，压缩到 X」)
    const results: Picked[] = [];
    let compressedCount = 0;
    let minEdge = Infinity;
    try {
      for (const file of files) {
        const compressed = await compressImage(file);
        const error = await validateImageFile(compressed.file);
        if (error) {
          revokePickedUrls(results);
          setError(error);
          return;
        }
        if (compressed.compressed) {
          compressedCount++;
          minEdge = Math.min(minEdge, compressed.edge ?? 0);
        }
        results.push({
          file: compressed.file,
          url: URL.createObjectURL(compressed.file),
          size: compressed.file.size,
          compressed: compressed.compressed,
          edge: compressed.edge,
        });
      }
    } catch (cause) {
      revokePickedUrls(results);
      setError(cause instanceof Error ? cause.message : '图片处理失败，请重试');
      return;
    }
    const nextTotal = [...pickedRef.current, ...results].reduce((sum, item) => sum + item.size, 0);
    if (nextTotal > MAX_TOTAL_BYTES) {
      revokePickedUrls(results);
      setError(`一次上传总大小不能超过 ${MAX_TOTAL_MB}MB`);
      return;
    }
    pickedRef.current = [...pickedRef.current, ...results];
    setPicked((prev) => [...prev, ...results]);
    if (compressedCount > 0) {
      setNotice(
        `图片已自动压缩，压缩到 ${Number.isFinite(minEdge) ? minEdge : MAX_EDGE}px 以内` +
          (compressedCount < results.length ? `（${compressedCount} 张被压缩）` : ''),
      );
    }
  }, [allowedLabel, isSupportedImageFile, validateImageFile]);

  /** 移除某张 */
  const removeAt = (index: number) => {
    setPicked((prev) => {
      const target = prev[index];
      if (target) {
        URL.revokeObjectURL(target.url);
        pickedRef.current = pickedRef.current.filter((item) => item.url !== target.url);
      }
      return prev.filter((_, current) => current !== index);
    });
  };

  /** 调整顺序 —— 线上实拍的左右箭头, 顺序即电脑端参考图位的构图顺序 */
  const move = (index: number, delta: -1 | 1) => {
    setPicked((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  /** 提交 */
  const submit = useCallback(async () => {
    if (!picked.length) {
      setError('请先选择图片');
      return;
    }
    setPhase('uploading');
    setError(null);
    try {
      await mobileUploadApi.receive(
        sessionId,
        token,
        picked.map((item) => item.file),
      );
      setPhase('success');
    } catch (cause) {
      setPhase('error');
      setError((cause as Error).message || '上传失败');
    }
  }, [picked, sessionId, token]);

  const totalSize = useMemo(
    () => picked.reduce((sum, item) => sum + item.size, 0),
    [picked],
  );

  return { picked, phase, setPhase, error, notice, totalSize, addFiles, removeAt, move, submit };
}
