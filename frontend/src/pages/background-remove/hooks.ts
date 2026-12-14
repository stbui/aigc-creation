/**
 * 一键抠图页面的 Hook 入口。
 *
 * 按职责拆分，再由 `useBackgroundRemove` 组合成页面唯一的 controller：
 * - `useMattingSettings`  背景色与生成参数：色板 / 自定义 HEX / 不透明度 / 比例 / 分辨率 / 设置浮层
 * - `useMattingUpload`    图片位：换图时作废旧结果（叠加共享 `useToolUploadSlots`）
 * - `useMattingResult`    结果归一化与灯箱索引
 * - `useMattingSubmit.ts` 写操作：提交参数拼装与 `run`
 *
 * 约定: `background-remove/` 下的文件不从 `src/hooks` / `src/context` 直接取 hook,
 * 一律经由本文件；hook 不含 JSX，不直接操作页面 DOM。
 */

import { useToolDraft } from '../../hooks/useToolDraft';
import { useCallback, useMemo, useRef, useState } from 'react';

import { useAuth } from '../../context/AuthContext';
import { useCapabilityRuntime } from '../../hooks/useCapabilityRuntime';
import { useCreditCost, useCreditLabel } from '../../hooks/useCreditLabel';
import { useToolTask } from '../../hooks/useToolTask';
import { useToolHistory } from '../../hooks/useToolHistory';
import { useToolUploadSlots } from '../../hooks/useToolUploadSlots';
import { useApp } from '../../ui';
import type { ToolAsset, ToolResult, UploadSpec } from './components';
import { CAPABILITY, DEFAULT_CUSTOM_COLOR } from './constants';
import { useMattingSubmit } from './useMattingSubmit';
import { colorLabelOf, isValidHexColor } from './utils';

/** 外部 hook 转出: 目录内其他文件只从本文件取。 */
export {
  useApp,
  useAuth,
  useCapabilityRuntime,
  useCreditCost,
  useCreditLabel,
  useToolTask,
  useToolHistory,
  useToolUploadSlots,
};

/* -------------------------------------------------------------------------- */
/* 背景色与生成参数                                                            */
/* -------------------------------------------------------------------------- */

/** 背景色、比例、分辨率与设置浮层；表单合法性随自定义 HEX 实时变化。 */
function useMattingSettings() {
  const [
    { selectedColor, customColor, customAlpha, ratio, resolution },
    {
      selectedColor: setSelectedColor,
      customColor: setCustomColor,
      customAlpha: setCustomAlpha,
      ratio: setRatio,
      resolution: setResolution,
    },
  ] = useToolDraft(() => ({
    selectedColor: 'transparent',
    customColor: DEFAULT_CUSTOM_COLOR,
    customAlpha: 100,
    ratio: 'original',
    resolution: '1k',
  }));
  const [settingsOpen, setSettingsOpen] = useState(false);

  const toggleSettings = useCallback(() => setSettingsOpen((open) => !open), []);
  const customColorValid = isValidHexColor(customColor);
  const formValid = selectedColor !== 'custom' || customColorValid;
  const colorLabel = colorLabelOf(selectedColor, customColor, customAlpha);

  return {
    selectedColor,
    setSelectedColor,
    customColor,
    setCustomColor,
    customAlpha,
    setCustomAlpha,
    ratio,
    setRatio,
    resolution,
    setResolution,
    settingsOpen,
    toggleSettings,
    customColorValid,
    formValid,
    colorLabel,
  };
}

/* -------------------------------------------------------------------------- */
/* 图片位                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * 图片位：换图时通知页面清掉原图快照并作废旧结果。
 *
 * `useToolUploadSlots` 的 `onImagesChange` 在恢复同一张图时也会触发，这里按
 * 素材 id 去重，避免同图回填把刚生成的结果清掉。
 */
function useMattingUpload(upload: UploadSpec, onImageChange: () => void) {
  const lastImageIdRef = useRef<string | null>(null);

  const handleImagesChange = useCallback(
    (images: ToolAsset[]) => {
      const next = images[0];
      const nextId = next?.id ?? null;
      if (lastImageIdRef.current === nextId) return;
      lastImageIdRef.current = nextId;
      onImageChange();
    },
    [onImageChange],
  );

  return useToolUploadSlots({
    upload,
    replaceUpload: true,
    onImagesChange: handleImagesChange,
  });
}

/* -------------------------------------------------------------------------- */
/* 结果与灯箱                                                                  */
/* -------------------------------------------------------------------------- */

/** 结果归一化：单条 / 多条 / 空都收成数组，并派生灯箱可切换的图片列表。 */
function useMattingResult(result: ToolResult | null) {
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const results = useMemo<ToolResult[]>(
    () => (result === null ? [] : Array.isArray(result) ? result : [result]),
    [result],
  );

  const lightboxItems = useMemo(
    () =>
      results
        .filter((item) => item.status === 'succeeded' && item.url && item.modality !== 'video')
        .map((item) => ({
          id: item.url!,
          // 产出自带素材 id：签名过期时查看器凭它换一次新地址
          assetId: item.assetId ?? item.url!,
          url: item.url!,
          width: item.width,
          height: item.height,
        })),
    [results],
  );

  const lightboxIndex = lightboxUrl
    ? lightboxItems.findIndex((item) => item.url === lightboxUrl)
    : -1;

  return { results, lightboxUrl, setLightboxUrl, lightboxItems, lightboxIndex };
}

/* -------------------------------------------------------------------------- */
/* 组合器                                                                      */
/* -------------------------------------------------------------------------- */

export function useBackgroundRemove(upload: UploadSpec) {
  const { message } = useApp();
  const { token } = useAuth();
  const { submitting, result, run, invalidate } = useToolTask({
    capability: CAPABILITY,
    successMessage: '抠图结果已生成',
  });
  const { blocked: capabilityBlocked, reason: unavailableReason } =
    useCapabilityRuntime(CAPABILITY);
  const blocked = Boolean(token) && capabilityBlocked;
  const creditCost = useCreditCost(CAPABILITY);
  const autoCreditLabel = useCreditLabel(CAPABILITY);

  const settings = useMattingSettings();
  /*
   * 结果编辑器需要原图做对比；提交时记录本次实际输入与比例，避免用户随后
   * 换图/改设置时把旧结果和新素材拼在一起。
   */
  const [sourceUrl, setSourceUrl] = useState('');
  const [outputRatio, setOutputRatio] = useState('original');

  const handleImageChange = useCallback(() => {
    setSourceUrl('');
    invalidate();
  }, [invalidate, setSourceUrl]);

  const uploads = useMattingUpload(upload, handleImageChange);
  const { results, lightboxUrl, setLightboxUrl, lightboxItems, lightboxIndex } =
    useMattingResult(result);
  const history = useToolHistory(CAPABILITY, result?.url);

  const { canSubmit, submit } = useMattingSubmit({
    images: uploads.images,
    uploading: uploads.uploading,
    formValid: settings.formValid,
    selectedColor: settings.selectedColor,
    customColor: settings.customColor,
    customColorValid: settings.customColorValid,
    customAlpha: settings.customAlpha,
    ratio: settings.ratio,
    resolution: settings.resolution,
    blocked,
    unavailableReason,
    submitting,
    run,
    notice: message,
    setSourceUrl,
    setOutputRatio,
  });

  /** 比例同时驱动结果编辑器；表单改动即更新预览口径，提交时再记一次快照。 */
  const changeRatio = useCallback(
    (next: string) => {
      settings.setRatio(next);
      setOutputRatio(next);
    },
    [setOutputRatio, settings.setRatio],
  );

  const creditLabel = creditCost === 0 ? '限时免费' : autoCreditLabel ?? undefined;

  return {
    uploads,
    settings,
    submitting,
    result,
    results,
    history,
    sourceUrl,
    outputRatio,
    blocked,
    unavailableReason,
    creditLabel,
    canSubmit,
    submit,
    changeRatio,
    lightbox: {
      url: lightboxUrl,
      setUrl: setLightboxUrl,
      items: lightboxItems,
      index: lightboxIndex,
    },
  };
}

export type BackgroundRemoveController = ReturnType<typeof useBackgroundRemove>;
