import { useToolDraft } from '../../hooks/useToolDraft';
import { useCallback, useMemo, useState } from 'react';

import { type ModelQuoteState, useModelQuote } from '../../hooks/useModelQuote';

interface WatermarkPricingInputs {
  /** 能力 id（与后端 capability.registry 一致） */
  capability: string;
  /** 本次请求必然提交的输入槽位（水印页固定带遮罩） */
  requiredInputs?: readonly string[];
  autoCreditLabel: string | null;
  creditCost: number | null;
}

/**
 * 高级设置、模型选择与报价状态。
 *
 * 本 hook 是报价的组合根：比例 / 画质由它持有，`useModelQuote` 用同一份
 * `quoteOptions` 报价，因此「提交门禁是否放行」与「价签显示多少」永远基于
 * 同一组参数。
 *
 * 报价不能由 `ModelPicker` 的回调驱动 —— 选择器挂在高级设置浮层里，浮层
 * 不展开时不渲染，主按钮会在默认路径上永久禁用。报价状态留在页面层，浮层
 * 开不开都只有一份。
 */
export function useWatermarkPricing({
  capability,
  requiredInputs = [],
  autoCreditLabel,
  creditCost,
}: WatermarkPricingInputs) {
  const [{ ratio, resolution }, { ratio: setRatio, resolution: setResolution }] = useToolDraft(() => ({
    ratio: 'original',
    resolution: '1k',
  }));
  const [settingsOpen, setSettingsOpen] = useState(false);

  /*
   * 传给 `ModelPicker` 的报价参数与「当前报价是否对应当下参数」的判据必须同源：
   * 引用同一份 `quoteOptions`，指纹由 `quoteFingerprintOf` 统一拼出。
   * 此前这里自造 `${selectedModelId}:${JSON.stringify(...)}`，与选择器上报的
   * `capability:id:optionsKey` 永不相等，主按钮因此永久禁用。
   */
  const quoteOptions = useMemo(() => ({ ratio, resolution }), [ratio, resolution]);
  const quoteState: ModelQuoteState = useModelQuote({
    capability,
    requiredInputs,
    options: quoteOptions,
  });

  const modelQuote = quoteState.quote;
  const quoteReady = quoteState.ready;
  const creditLabel =
    modelQuote === null
      ? creditCost === 0
        ? '限时免费'
        : (autoCreditLabel ?? undefined)
      : modelQuote === 0
        ? '免费'
        : `本次约 ${modelQuote} 积分（按所选模型）`;

  const toggleSettings = useCallback(() => setSettingsOpen((value) => !value), []);

  return {
    ratio,
    setRatio,
    resolution,
    setResolution,
    quoteOptions,
    settingsOpen,
    toggleSettings,
    quoteReady,
    creditLabel,
    /** 页面层报价状态，选择器展开时复用（浮层关闭时报价仍然有效） */
    quoteState,
  };
}
