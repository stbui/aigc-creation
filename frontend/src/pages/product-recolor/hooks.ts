/**
 * 商品换色页面的 hooks —— 目录内文件的唯一 hooks 入口。
 *
 * 本文件持有换色任务、表单与预览的共享状态。
 *
 * 约定: `product-recolor/` 下的文件不从 `src/hooks` / `src/context` 直接取 hook,
 * 一律经由本文件 —— 目录内新增通用 hook 时在这里补一行 re-export。
 */

import { useToolDraft } from '../../hooks/useToolDraft';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useCapabilityRuntime } from '../../hooks/useCapabilityRuntime';
import { useCreditLabel } from '../../hooks/useCreditLabel';
import { useToolTask } from '../../hooks/useToolTask';
import { useToolHistory } from '../../hooks/useToolHistory';
import { useToolUploadSlots } from '../../hooks/useToolUploadSlots';
import { useApp } from '../../ui';
import { assetIdForUrl } from '../../domain/media';
import type { ToolAsset } from './components';
import { CAPABILITY, DEFAULT_COLOR, DEFAULT_CUSTOM_COLOR, UPLOAD_SPEC } from './constants';
import { colorLabelOf, isValidHexColor, measureImageAspect, normalizeHexColor, recolorPayload } from './utils';

export function useRecolor() {
  const { message } = useApp();
  const { token } = useAuth();
  const { blocked: capabilityBlocked, reason } = useCapabilityRuntime(CAPABILITY);
  const creditLabel = useCreditLabel(CAPABILITY);
  const { submitting, result, setResult, run, invalidate } = useToolTask({
    capability: CAPABILITY,
    successMessage: '换色结果已生成',
  });
  const blocked = Boolean(token) && capabilityBlocked;
  const lastImageId = useRef<string | null>(null);
  const [
    { color, customColor, ratio, resolution },
    {
      color: setColor,
      customColor: setCustomColor,
      ratio: setRatio,
      resolution: setResolution,
    },
  ] = useToolDraft(() => ({
    color: DEFAULT_COLOR,
    customColor: DEFAULT_CUSTOM_COLOR,
    ratio: 'original',
    resolution: '1k',
  }));
  const [sourceAspect, setSourceAspect] = useState<number>();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const onImagesChange = useCallback((images: ToolAsset[]) => {
    const id = images[0]?.id ?? null;
    if (lastImageId.current === id) return;
    lastImageId.current = id;
    setSourceAspect(undefined);
    invalidate();
  }, [invalidate]);

  const onHistoryReuse = useCallback(() => {
    setSourceAspect(undefined);
    setResult(null);
  }, [setResult]);

  const slots = useToolUploadSlots({ upload: UPLOAD_SPEC, replaceUpload: true, onImagesChange, onHistoryReuse });
  const { images, uploading, reuseHistoryTask } = slots;
  const historyData = useToolHistory(CAPABILITY, result?.url);
  const history = useMemo(() => ({
    collapsed,
    toggle: () => setCollapsed((value) => !value),
    reuseTask: reuseHistoryTask,
  }), [collapsed, reuseHistoryTask]);

  const settings = { ratio, resolution };
  const canSubmit = images.length > 0 && !uploading && (color !== 'custom' || isValidHexColor(customColor));
  const results = useMemo(() => (result ? [result] : []), [result]);

  const submit = () => {
    if (!canSubmit || submitting) return;
    if (blocked) {
      message.warning(reason || '该功能当前不可提交');
      return;
    }
    const url = images[0]?.url;
    if (url) measureImageAspect(url, setSourceAspect);
    void run(images, recolorPayload(color, normalizeHexColor(customColor) ?? '', settings));
  };

  return {
    slots,
    history,
    historyData,
    result,
    previewUrl,
    /** 预览地址对应的素材 id：签名过期时查看器凭它换新地址 */
    previewAssetId: assetIdForUrl(previewUrl, [...images, result]),
    setPreviewUrl,
    input: {
      color,
      setColor,
      customColor,
      setCustomColor,
      settings,
      setRatio,
      setResolution,
      settingsOpen,
      toggleSettings: () => setSettingsOpen((open) => !open),
      creditLabel: creditLabel ?? undefined,
      unavailableReason: blocked && !submitting ? reason : undefined,
      disabled: !canSubmit || blocked,
      submitting,
      onSubmit: submit,
    },
    output: {
      submitting,
      results,
      images,
      resultTag: colorLabelOf(color, customColor),
      generatingAspect: sourceAspect,
      onPreview: setPreviewUrl,
      onRegenerate: submit,
    },
  };
}

export type RecolorController = ReturnType<typeof useRecolor>;
