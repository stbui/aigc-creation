/**
 * 产品精修页面的 hooks —— 目录内文件的唯一 hooks 入口。
 *
 * 本文件持有产品精修任务、表单草稿、提交快照、上传位、预览与历史栏状态。
 *
 * 约定: `product-retouch/` 下的文件不从 `src/hooks` / `src/context` 直接取 hook,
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
import { resultCompareOf } from '../../domain/generation';
import { assetIdForUrl } from '../../domain/media';
import type { ToolAsset, ToolResult, UploadSpec } from './components';
import { CAPABILITY, DEFAULT_MODE } from './constants';
import { modeLabelOf, retouchPayload, type RetouchSettings } from './utils';

/** 任务提交 / 结果状态 (能力固定为 enhance) */
export { useToolTask } from '../../hooks/useToolTask';

/**
 * 精修页的**业务控制器** —— 「表单草稿 + 提交快照 + 结果比较视图」。
 *
 * 为什么从页面抽出来：
 *   1. 页面此前同时持有 `mode / note / sourceUrl` 三个状态、提交前快照、
 *      历史复用清理和**结果比较的三个子条件**；条件漏一个就会拿上一张原图
 *      与本张结果做对比，用户看到两边不是同一张图。
 *   2. 三个子条件（成功 / 有结果地址 / 有本次原图）现在由
 *      `domain/generation.resultCompareOf` 单一判定，页面只消费结果。
 *   3. 提交快照写成「先记 sourceUrl，再发任务」的固定顺序；调换顺序会让
 *      快速换图时把新图的地址配到旧结果上。
 *
 * 返回的形状与页面现有用法逐字兼容：`submitting / result / resultTag /
 * resultCompare / submit / handleHistoryReuse / invalidate`。
 */
export function useRetouchController() {
  const { submitting, result, setResult, run, invalidate } = useToolTask({
    capability: CAPABILITY,
    successMessage: '精修结果已生成',
  });

  const [{ mode, note }, { mode: setMode, note: setNote }] = useToolDraft(() => ({
    mode: DEFAULT_MODE,
    note: '',
  }));
  /**
   * 本次提交实际使用的原图地址。
   *
   * 只在 `submit` 里写入，不在上传位变化时写入 —— 结果卡比较的是「产出这张
   * 结果时用的原图」，不是「此刻上传位里的图」。
   */
  const [sourceUrl, setSourceUrl] = useState('');

  const handleHistoryReuse = useCallback(() => {
    setSourceUrl('');
    setResult(null);
  }, [setResult]);

  /** 换图时清掉提交快照：上一张原图不能参与本轮结果的对比。 */
  const clearSourceSnapshot = useCallback(() => setSourceUrl(''), []);

  const submit = useCallback(
    (inputs: ToolAsset[], settings: RetouchSettings) => {
      setSourceUrl(inputs[0]?.url ?? '');
      return run(inputs, retouchPayload(mode, note, settings));
    },
    [mode, note, run],
  );

  const resultCompare = resultCompareOf(result, sourceUrl, {
    beforeLabel: '参考图片',
    afterLabel: '精修结果',
  });

  return {
    submitting,
    result,
    setResult,
    invalidate,
    mode,
    setMode,
    note,
    setNote,
    sourceUrl,
    /** 未登记的模式不显示角标，由页面决定回落文案 */
    resultTag: modeLabelOf(mode),
    resultCompare,
    submit,
    handleHistoryReuse,
    clearSourceSnapshot,
  };
}

/**
 * 精修页的页面级状态 —— 在控制器之上接上传位、能力运行时、价格、预览与历史栏。
 *
 * 页面（`page.tsx`）只消费本 hook 的返回值；布局在上层，左栏在 `Left.tsx`。
 */
export function useProductRetouch(upload: UploadSpec) {
  const { message } = useApp();
  const { token } = useAuth();
  const { blocked: capabilityBlocked, reason: unavailableReason } =
    useCapabilityRuntime(CAPABILITY);
  const creditLabel = useCreditLabel(CAPABILITY);
  const controller = useRetouchController();
  const { invalidate, clearSourceSnapshot } = controller;

  const [{ ratio, resolution }, { ratio: setRatio, resolution: setResolution }] = useToolDraft(() => ({
    ratio: 'original',
    resolution: '1k',
  }));
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [historyCollapsed, setHistoryCollapsed] = useState(false);
  const lastImageId = useRef<string | null>(null);

  /** 图片位变化：新图进来时清掉上一轮结果与提交快照，避免旧图配新结果。 */
  const handleImagesChange = useCallback(
    (images: ToolAsset[]) => {
      const imageId = images[0]?.id ?? null;
      if (lastImageId.current === imageId) return;
      lastImageId.current = imageId;
      clearSourceSnapshot();
      setPreviewUrl(null);
      invalidate();
    },
    [clearSourceSnapshot, invalidate],
  );

  const slots = useToolUploadSlots({
    upload,
    replaceUpload: true,
    onImagesChange: handleImagesChange,
    onHistoryReuse: controller.handleHistoryReuse,
  });
  const { images, uploading, reuseHistoryTask } = slots;
  const historyData = useToolHistory(CAPABILITY, controller.result?.url);
  const blocked = Boolean(token) && capabilityBlocked;
  const canSubmit = images.length > 0 && !uploading;
  const results = useMemo<ToolResult[]>(
    () => (controller.result ? [controller.result] : []),
    [controller.result],
  );

  const history = useMemo(
    () => ({
      collapsed: historyCollapsed,
      toggle: () => setHistoryCollapsed((collapsed) => !collapsed),
      reuseTask: reuseHistoryTask,
    }),
    [historyCollapsed, reuseHistoryTask],
  );

  const submit = async () => {
    if (!canSubmit || controller.submitting) return;
    if (blocked) {
      message.warning(unavailableReason || '该功能当前不可提交');
      return;
    }
    await controller.submit(images, { ratio, resolution });
  };

  return {
    slots,
    history,
    historyData,
    mode: controller.mode,
    setMode: controller.setMode,
    note: controller.note,
    setNote: controller.setNote,
    result: controller.result,
    results,
    images,
    previewUrl,
    /** 预览地址对应的素材 id：签名过期时查看器凭它换新地址 */
    previewAssetId: assetIdForUrl(previewUrl, [...images, controller.result]),
    setPreviewUrl,
    resultTag: controller.resultTag ?? '精修结果',
    resultCompare: controller.resultCompare,
    blocked,
    unavailableReason,
    creditLabel: creditLabel ?? undefined,
    ratio,
    setRatio,
    resolution,
    setResolution,
    settingsOpen,
    toggleSettings: () => setSettingsOpen((open) => !open),
    submitting: controller.submitting,
    canSubmit,
    submit,
  };
}

export type ProductRetouchController = ReturnType<typeof useProductRetouch>;
