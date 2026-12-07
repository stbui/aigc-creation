import { useCallback, useMemo, useState } from 'react';

import { quoteFingerprintOf } from '../../lib/models';
import type { PublicModelGroup } from './components';

interface WatermarkPricingInputs {
  /** 能力 id（与后端 capability.registry 一致） */
  capability: string;
  autoCreditLabel: string | null;
  creditCost: number | null;
}

/** 高级设置、模型选择与报价状态。 */
export function useWatermarkPricing({
  capability,
  autoCreditLabel,
  creditCost,
}: WatermarkPricingInputs) {
  const [ratio, setRatio] = useState('original');
  const [resolution, setResolution] = useState('1k');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [modelQuote, setModelQuote] = useState<number | null>(null);
  const [quoteFingerprint, setQuoteFingerprint] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState('');
  const [selectedModelAvailable, setSelectedModelAvailable] = useState(false);

  /*
   * 本页传给 `ModelPicker` 的报价参数与「当前报价是否对应当下参数」的判据
   * 必须同源：引用同一份 `quoteOptions`，指纹由 `quoteFingerprintOf` 统一拼出。
   * 此前这里自造 `${selectedModelId}:${JSON.stringify(...)}`，与选择器上报的
   * `capability:id:optionsKey` 永不相等，主按钮因此永久禁用。
   */
  const quoteOptions = useMemo(() => ({ ratio, resolution }), [ratio, resolution]);
  const currentQuoteFingerprint = quoteFingerprintOf(capability, selectedModelId, quoteOptions);
  const quoteReady =
    modelQuote !== null &&
    selectedModelAvailable &&
    quoteFingerprint === currentQuoteFingerprint;
  const creditLabel =
    modelQuote === null
      ? creditCost === 0
        ? '限时免费'
        : (autoCreditLabel ?? undefined)
      : modelQuote === 0
        ? '免费'
        : `本次约 ${modelQuote} 积分（按所选模型）`;

  const toggleSettings = useCallback(() => setSettingsOpen((value) => !value), []);
  const onModelChange = useCallback((model: PublicModelGroup | null) => {
    setSelectedModelId(model?.id ?? '');
    setSelectedModelAvailable(Boolean(model?.available));
  }, []);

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
    onModelQuoteChange: setModelQuote,
    onQuoteFingerprintChange: setQuoteFingerprint,
    onModelChange,
  };
}
