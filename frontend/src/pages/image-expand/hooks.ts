/**
 * 智能扩图页面的 hooks —— 目录内文件的唯一 hooks 入口。
 *
 * 本文件持有扩图任务、占比、位置、上传位、预览和历史栏状态。
 *
 * 约定: `image-expand/` 下的文件不从 `src/hooks` / `src/context` 直接取 hook,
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
import type { ToolAsset, ToolResult, UploadSpec } from './components';
import {
  CAPABILITY,
  DEFAULT_OCCUPY,
} from './constants';
import {
  committedOccupyOf,
  effectiveOccupyOf,
  expandPayload,
  isOccupyInputValid,
  loadImageSize,
  positionLabelOf,
} from './utils';

export function useImageExpand(upload: UploadSpec) {
  const { message } = useApp();
  const { token } = useAuth();
  const { blocked: capabilityBlocked, reason: unavailableReason } =
    useCapabilityRuntime(CAPABILITY);
  const creditLabel = useCreditLabel(CAPABILITY);
  const { submitting, result, setResult, run, invalidate } = useToolTask({
    capability: CAPABILITY,
    successMessage: '扩图结果已生成',
  });

  const [
    { occupy, occupyText, position, ratio, previewRatio, resolution },
    {
      occupy: setOccupy,
      occupyText: setOccupyText,
      position: setPosition,
      ratio: setRatio,
      previewRatio: setPreviewRatio,
      resolution: setResolution,
    },
  ] = useToolDraft(() => ({
    occupy: DEFAULT_OCCUPY,
    occupyText: '',
    position: 'center',
    ratio: 'original',
    previewRatio: 'original',
    resolution: '1k',
  }));
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [historyCollapsed, setHistoryCollapsed] = useState(false);
  const lastImageId = useRef<string | null>(null);

  const occupyValid = isOccupyInputValid(occupyText);
  const effectiveOccupy = effectiveOccupyOf(occupyText, occupy);
  const blocked = Boolean(token) && capabilityBlocked;
  const results = useMemo<ToolResult[]>(() => (result ? [result] : []), [result]);

  const handleImagesChange = useCallback(
    (images: ToolAsset[]) => {
      const imageId = images[0]?.id ?? null;
      if (lastImageId.current === imageId) return;
      lastImageId.current = imageId;
      setPreviewUrl(null);
      invalidate();
    },
    [invalidate],
  );

  const handleHistoryReuse = useCallback(() => {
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
  const canSubmit = images.length > 0 && !uploading && !preparing && occupyValid;
  const settings = { ratio, resolution };
  const history = useMemo(
    () => ({
      collapsed: historyCollapsed,
      toggle: () => setHistoryCollapsed((collapsed) => !collapsed),
      reuseTask: reuseHistoryTask,
    }),
    [historyCollapsed, reuseHistoryTask],
  );

  const commitOccupy = () => {
    const next = committedOccupyOf(occupyText);
    if (next === null) return;
    setOccupy(next);
    setOccupyText('');
  };

  const selectOccupy = (value: number) => {
    setOccupy(value);
    setOccupyText('');
  };

  const changeRatio = (next: string) => {
    setRatio(next);
    setPreviewRatio(next);
  };

  const submit = async () => {
    if (!canSubmit || submitting) return;
    if (!occupyValid) {
      message.error('原图占比需为 1-99% 的整数');
      return;
    }
    if (blocked) {
      message.warning(unavailableReason || '该功能当前不可提交');
      return;
    }
    setPreparing(true);
    try {
      const size = await loadImageSize(images[0]?.url ?? '');
      await run(
        images,
        expandPayload(
          size.width,
          size.height,
          settings,
          effectiveOccupy,
          position,
        ),
      );
    } catch (error) {
      console.error('[image-expand] failed to prepare task', error);
      message.error('扩图参数计算失败，请稍后重试');
    } finally {
      setPreparing(false);
    }
  };

  return {
    slots,
    history,
    historyData,
    occupy,
    occupyText,
    setOccupyText,
    occupyValid,
    effectiveOccupy,
    commitOccupy,
    selectOccupy,
    position,
    setPosition,
    ratio,
    changeRatio,
    previewRatio,
    resolution,
    setResolution,
    settings,
    settingsOpen,
    toggleSettings: () => setSettingsOpen((open) => !open),
    result,
    results,
    resultTag: `占比 ${effectiveOccupy}% · ${positionLabelOf(position) ?? ''}`,
    previewUrl,
    /**
     * 预览地址对应的素材 id：签名过期时查看器凭它换新地址。
     *
     * 预览可能来自上传位或当前产出，两者都带素材 id；都没有时回落地址本身。
     */
    previewAssetId: assetIdForUrl(previewUrl, [...images, result]),
    setPreviewUrl,
    blocked,
    unavailableReason,
    creditLabel: creditLabel ?? undefined,
    submitting,
    preparing,
    canSubmit,
    submit,
  };
}

export type ImageExpandController = ReturnType<typeof useImageExpand>;
