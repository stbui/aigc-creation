import { useCallback, useState } from 'react';

import type { PublicModelGroup } from './components';

interface WatermarkPricingInputs {
  autoCreditLabel: string | null;
  creditCost: number | null;
}

/** 高级设置、模型选择与报价状态。 */
export function useWatermarkPricing({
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

  const currentQuoteFingerprint = `${selectedModelId}:${JSON.stringify({ ratio, resolution })}`;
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
    settingsOpen,
    toggleSettings,
    quoteReady,
    creditLabel,
    onModelQuoteChange: setModelQuote,
    onQuoteFingerprintChange: setQuoteFingerprint,
    onModelChange,
  };
}
