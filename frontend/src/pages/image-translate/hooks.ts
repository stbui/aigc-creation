/**
 * 图片翻译页面的 hooks —— 目录内文件的唯一 hooks 入口。
 *
 * 本文件持有图片翻译任务、语言、上传位、预览和历史栏状态。
 *
 * 约定: `image-translate/` 下的文件不从 `src/hooks` / `src/context` 直接取 hook,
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
import type { ToolAsset, ToolResult, UploadSpec } from './components';
import { CAPABILITY, DEFAULT_TARGET_LANG } from './constants';
import { languageLabelOf, languageOptions, translatePayload } from './utils';

export function useImageTranslate(upload: UploadSpec) {
  const { message } = useApp();
  const { token } = useAuth();
  const runtime = useCapabilityRuntime(CAPABILITY);
  const creditLabel = useCreditLabel(CAPABILITY);
  const { submitting, result, run, invalidate } = useToolTask({
    capability: CAPABILITY,
    successMessage: '翻译结果已生成',
  });

  const [
    { targetLang, protect, resolution },
    { targetLang: setTargetLang, protect: setProtect, resolution: setResolution },
  ] = useToolDraft(() => ({
    targetLang: DEFAULT_TARGET_LANG,
    protect: true,
    resolution: '1k',
  }));
  const [sourceUrl, setSourceUrl] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyCollapsed, setHistoryCollapsed] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const lastImageId = useRef<string | null>(null);

  const resetResult = useCallback(() => {
    setSourceUrl('');
    invalidate();
  }, [invalidate]);

  const handleImagesChange = useCallback(
    (images: ToolAsset[]) => {
      const imageId = images[0]?.id ?? null;
      if (lastImageId.current === imageId) return;
      lastImageId.current = imageId;
      setPreviewUrl(null);
      resetResult();
    },
    [resetResult],
  );

  const slots = useToolUploadSlots({
    upload,
    replaceUpload: true,
    onImagesChange: handleImagesChange,
    onHistoryReuse: resetResult,
  });
  const { images, uploading, reuseHistoryTask } = slots;
  const historyData = useToolHistory(CAPABILITY, result?.url);
  const blocked = Boolean(token) && runtime.blocked;
  const canSubmit = images.length > 0 && !uploading;
  const settings = { ratio: 'original', resolution };
  const results = useMemo<ToolResult[]>(() => (result ? [result] : []), [result]);
  const languages = languageOptions();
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
      message.warning(runtime.reason || '该功能当前不可提交');
      return;
    }
    setSourceUrl(images[0].url);
    await run(images, translatePayload(targetLang, protect, settings));
  };

  const resultUrl = result?.status === 'succeeded' ? result.url : undefined;
  /** 预览可能来自上传位或当前产出；两者都带素材 id，供签名过期后换新地址 */
  const previewSource = previewUrl ? images.find((image) => image.url === previewUrl) : undefined;
  const preview = previewSource
    ? { id: previewSource.id, assetId: previewSource.id, url: previewSource.url }
    : previewUrl && resultUrl === previewUrl
      ? {
          id: resultUrl,
          assetId: result?.assetId ?? resultUrl,
          url: resultUrl,
          width: result?.width,
          height: result?.height,
        }
      : null;

  return {
    slots,
    history,
    historyData,
    targetLang,
    setTargetLang,
    protect,
    setProtect,
    languages,
    result,
    results,
    preview,
    setPreviewUrl,
    resultTag: languageLabelOf(languages, targetLang),
    resultCompare:
      resultUrl && sourceUrl
        ? { beforeUrl: sourceUrl, beforeLabel: '参考图片', afterLabel: '翻译结果' }
        : undefined,
    blocked,
    unavailableReason: runtime.reason,
    creditLabel: creditLabel ?? undefined,
    resolution,
    setResolution,
    settings,
    settingsOpen,
    toggleSettings: () => setSettingsOpen((open) => !open),
    submitting,
    canSubmit,
    submit,
  };
}

export type ImageTranslateController = ReturnType<typeof useImageTranslate>;
