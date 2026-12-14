/**
 * 旋转角度页面的 hooks —— 目录内文件的唯一 hooks 入口。
 *
 * 本文件持有旋转任务、上传位、角度、高级设置、预览与历史栏状态。
 *
 * 约定: `rotate-angle/` 下的文件不从 `src/hooks` / `src/context` 直接取 hook,
 * 一律经由本文件 —— 目录内新增通用 hook 时在这里补一行 re-export。
 */

import { useToolDraft } from '../../hooks/useToolDraft';
import { useCallback, useMemo, useRef, useState } from 'react';

import { useAuth } from '../../context/AuthContext';
import { useUploadLimits } from '../../context/UploadLimitsContext';
import { useCapabilityRuntime } from '../../hooks/useCapabilityRuntime';
import { useCreditLabel } from '../../hooks/useCreditLabel';
import { useToolTask } from '../../hooks/useToolTask';
import { useToolHistory } from '../../hooks/useToolHistory';
import { useToolUploadSlots } from '../../hooks/useToolUploadSlots';
import { useApp } from '../../ui';
import { assetIdForUrl } from '../../domain/media';
import type { ToolAsset, ToolResult, UploadSpec } from './components';
import {
  CAPABILITY,
  DEFAULT_PITCH,
  DEFAULT_YAW,
  DEFAULT_ZOOM,
  type RotateTab,
} from './constants';
import { resultTagOf, rotatePayload } from './utils';

export function useRotateAngle() {
  const { message } = useApp();
  const { token } = useAuth();
  const { allowedLabel } = useUploadLimits();
  const { blocked: capabilityBlocked, reason: unavailableReason } =
    useCapabilityRuntime(CAPABILITY);
  const creditLabel = useCreditLabel(CAPABILITY);
  const { submitting, result, setResult, run, invalidate } = useToolTask({
    capability: CAPABILITY,
    successMessage: '旋转结果已生成',
  });

  const upload = useMemo<UploadSpec>(
    () => ({
      title: '上传图片',
      required: true,
      max: 1,
      hint: `支持 ${allowedLabel}，最多 1 张`,
    }),
    [allowedLabel],
  );

  const [
    { tab, yaw, pitch, zoom, ratio, resolution },
    {
      tab: setTab,
      yaw: setYaw,
      pitch: setPitch,
      zoom: setZoom,
      ratio: setRatio,
      resolution: setResolution,
    },
  ] = useToolDraft(() => ({
    tab: 'subject' as RotateTab,
    yaw: DEFAULT_YAW,
    pitch: DEFAULT_PITCH,
    zoom: DEFAULT_ZOOM,
    ratio: 'original',
    resolution: '1k',
  }));
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sourceUrl, setSourceUrl] = useState('');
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
    setPreviewUrl(null);
    setResult(null);
  }, [setResult]);

  const slots = useToolUploadSlots({
    upload,
    replaceUpload: true,
    onImagesChange: handleImagesChange,
    onHistoryReuse: handleHistoryReuse,
  });
  const { images, uploading, reuseHistoryTask } = slots;
  const historyData = useToolHistory(CAPABILITY, result?.url);
  const blocked = Boolean(token) && capabilityBlocked;
  const canSubmit = images.length > 0 && !uploading;
  const settings = { ratio, resolution };
  const results = useMemo<ToolResult[]>(() => (result ? [result] : []), [result]);
  const history = useMemo(
    () => ({
      collapsed: historyCollapsed,
      toggle: () => setHistoryCollapsed((collapsed) => !collapsed),
      reuseTask: reuseHistoryTask,
    }),
    [historyCollapsed, reuseHistoryTask],
  );

  const resetAngles = () => {
    setYaw(DEFAULT_YAW);
    setPitch(DEFAULT_PITCH);
    setZoom(DEFAULT_ZOOM);
    message.info('已重置旋转参数');
  };

  const submit = async () => {
    if (!canSubmit || submitting) return;
    if (blocked) {
      message.warning(unavailableReason || '该功能当前不可提交');
      return;
    }
    setSourceUrl(images[0]?.url ?? '');
    await run(images, rotatePayload(tab, yaw, pitch, zoom, settings));
  };

  return {
    upload,
    slots,
    history,
    historyData,
    tab,
    setTab,
    yaw,
    setYaw,
    pitch,
    setPitch,
    zoom,
    setZoom,
    resetAngles,
    ratio,
    setRatio,
    resolution,
    setResolution,
    settings,
    settingsOpen,
    toggleSettings: () => setSettingsOpen((open) => !open),
    result,
    results,
    resultTag: resultTagOf(yaw, pitch, zoom),
    resultCompare:
      result?.status === 'succeeded' && result.url && sourceUrl
        ? { beforeUrl: sourceUrl, beforeLabel: '参考图片', afterLabel: '旋转结果' }
        : undefined,
    previewUrl,
    /** 预览地址对应的素材 id：签名过期时查看器凭它换新地址 */
    previewAssetId: assetIdForUrl(previewUrl, [...images, result]),
    setPreviewUrl,
    blocked,
    unavailableReason,
    creditLabel: creditLabel ?? undefined,
    submitting,
    canSubmit,
    submit,
  };
}

export type RotateAngleController = ReturnType<typeof useRotateAngle>;
