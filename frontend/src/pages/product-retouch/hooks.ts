/**
 * 产品精修页面的 hooks —— 目录内文件的唯一 hooks 入口。
 *
 * 本文件持有产品精修任务、表单、上传位、预览和历史栏状态。
 *
 * 约定: `product-retouch/` 下的文件不从 `src/hooks` / `src/context` 直接取 hook,
 * 一律经由本文件 —— 目录内新增通用 hook 时在这里补一行 re-export。
 */

import { useCallback, useMemo, useRef, useState } from 'react';

import { useAuth } from '../../context/AuthContext';
import { useCapabilityRuntime } from '../../hooks/useCapabilityRuntime';
import { useCreditLabel } from '../../hooks/useCreditLabel';
import { useToolTask } from '../../hooks/useToolTask';
import { useToolUploadSlots } from '../../hooks/useToolUploadSlots';
import { useApp } from '../../ui';
import type { ToolAsset, ToolResult, UploadSpec } from './components';
import { CAPABILITY, MODE_LABEL } from './constants';
import { retouchPayload } from './utils';

export function useProductRetouch(upload: UploadSpec) {
  const { message } = useApp();
  const { token } = useAuth();
  const { blocked: capabilityBlocked, reason: unavailableReason } =
    useCapabilityRuntime(CAPABILITY);
  const creditLabel = useCreditLabel(CAPABILITY);
  const { submitting, result, setResult, run, invalidate } = useToolTask({
    capability: CAPABILITY,
    successMessage: '精修结果已生成',
  });

  const [mode, setMode] = useState('comprehensive');
  const [note, setNote] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [ratio, setRatio] = useState('original');
  const [resolution, setResolution] = useState('1k');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [historyCollapsed, setHistoryCollapsed] = useState(false);
  const lastImageId = useRef<string | null>(null);

  const handleImagesChange = useCallback(
    (images: ToolAsset[]) => {
      const imageId = images[0]?.id ?? null;
      if (lastImageId.current === imageId) return;
      lastImageId.current = imageId;
      setSourceUrl('');
      setPreviewUrl(null);
      invalidate();
    },
    [invalidate],
  );

  const handleHistoryReuse = useCallback(() => {
    setSourceUrl('');
    setResult(null);
  }, [setResult]);

  const slots = useToolUploadSlots({
    upload,
    replaceUpload: true,
    onImagesChange: handleImagesChange,
    onHistoryReuse: handleHistoryReuse,
  });
  const { images, uploading, reuseHistoryTask } = slots;
  const blocked = Boolean(token) && capabilityBlocked;
  const canSubmit = images.length > 0 && !uploading;
  const results = useMemo<ToolResult[]>(() => (result ? [result] : []), [result]);

  const history = useMemo(
    () => ({
      collapsed: historyCollapsed,
      toggle: () => setHistoryCollapsed((collapsed) => !collapsed),
      reuseTask: reuseHistoryTask,
    }),
    [historyCollapsed, reuseHistoryTask],
  );

  const submit = async () => {
    if (!canSubmit || submitting) return;
    if (blocked) {
      message.warning(unavailableReason || '该创作工具当前不可提交');
      return;
    }
    setSourceUrl(images[0]?.url ?? '');
    await run(images, retouchPayload(mode, note, { ratio, resolution }));
  };

  return {
    slots,
    history,
    mode,
    setMode,
    note,
    setNote,
    result,
    results,
    images,
    previewUrl,
    setPreviewUrl,
    resultTag: MODE_LABEL[mode] ?? '精修结果',
    resultCompare:
      result?.status === 'succeeded' && result.url && sourceUrl
        ? { beforeUrl: sourceUrl, beforeLabel: '参考图片', afterLabel: '精修结果' }
        : undefined,
    blocked,
    unavailableReason,
    creditLabel: creditLabel ?? undefined,
    ratio,
    setRatio,
    resolution,
    setResolution,
    settingsOpen,
    toggleSettings: () => setSettingsOpen((open) => !open),
    submitting,
    canSubmit,
    submit,
  };
}

export type ProductRetouchController = ReturnType<typeof useProductRetouch>;
