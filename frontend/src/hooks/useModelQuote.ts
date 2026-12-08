import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { modelsApi } from '../lib/api';
import { toCredits } from '../lib/microcredits';
import {
  readSelectedModelId,
  subscribeModelSelection,
  writeSelectedModelId,
} from '../lib/modelSelection';
import {
  loadModels,
  modelsForCapability,
  type PublicModelGroup,
  quoteFingerprintOf,
  quoteOptionsKey,
} from '../lib/models';

export interface UseModelQuoteInputs {
  /** 能力 id（与后端 capability.registry 一致） */
  capability: string;
  /** 本次请求必然提交的输入槽位（如局部重绘的 `mask`） */
  requiredInputs?: readonly string[];
  /** 当前参数（比例 / 画质等）。给出时按所选模型实时报价 */
  options?: Record<string, unknown>;
  /** 实时报价（单张，积分）；null = 未取到报价 */
  onQuoteChange?: (credits: number | null) => void;
  /** 当前请求参数对应的报价指纹，每次参数 / 选型变化都会上报 */
  onQuoteFingerprintChange?: (fingerprint: string) => void;
  /** 当前真正会被 `resolveModel` 选中的模型；目录未加载或加载失败时为 null */
  onModelChange?: (model: PublicModelGroup | null) => void;
}

/** 一次报价只在「它请求时的参数」下有效 */
interface QuoteRecord {
  credits: number;
  fingerprint: string;
}

export interface ModelQuoteState {
  /** 本能力 + 输入合同的候选分组（含不可用项，选择器需要置灰列出） */
  candidates: PublicModelGroup[];
  selectedId: string;
  /** 当前真正会被 `resolveModel` 选中的模型；目录未加载或加载失败时为 null */
  selected: PublicModelGroup | null;
  /** 「这份报价对应哪组参数」——由 `quoteFingerprintOf` 统一拼出 */
  fingerprint: string;
  /** 对应当下模型与参数、可展示到价签的报价（积分）；未就绪时为 null */
  quote: number | null;
  /** 报价是否与当下模型 + 参数一致；提交门禁必须读它，不能只看 `quote !== null` */
  ready: boolean;
  select: (modelId: string) => void;
}

/**
 * 前台模型选择 + 实时报价的唯一状态源。
 *
 * 之所以单独成 hook 而不是留在 `ModelPicker` 里：选择器在工具页只挂在高级设置
 * 浮层中，浮层不展开时它根本不挂载，报价也就永远不会上报 —— 页面用「报价是否
 * 对应当下参数」做提交门禁时，主按钮会一直禁用。把状态提到页面层，浮层开不开
 * 都有一份报价；`ModelPicker` 只是这份状态的渲染层。
 *
 * 报价失败不是错误态：未登录、参数还没填全时接口会拒绝，此时价签回落到能力
 * 基础价，不额外渲染错误。
 */
export function useModelQuote({
  capability,
  requiredInputs = [],
  options,
  onQuoteChange,
  onQuoteFingerprintChange,
  onModelChange,
}: UseModelQuoteInputs): ModelQuoteState {
  const [models, setModels] = useState<PublicModelGroup[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [record, setRecord] = useState<QuoteRecord | null>(null);
  // 回调通常是内联 setState，用 ref 避免它进入报价 effect 依赖导致重复请求
  const onQuoteChangeRef = useRef(onQuoteChange);
  const onQuoteFingerprintChangeRef = useRef(onQuoteFingerprintChange);
  const onModelChangeRef = useRef(onModelChange);
  useEffect(() => {
    onQuoteChangeRef.current = onQuoteChange;
  }, [onQuoteChange]);
  useEffect(() => {
    onQuoteFingerprintChangeRef.current = onQuoteFingerprintChange;
  }, [onQuoteFingerprintChange]);
  useEffect(() => {
    onModelChangeRef.current = onModelChange;
  }, [onModelChange]);

  const requiredInputsKey = requiredInputs.join('|');
  const candidates = useMemo(
    () =>
      modelsForCapability(
        capability,
        models,
        requiredInputsKey ? requiredInputsKey.split('|') : [],
      ),
    [capability, models, requiredInputsKey],
  );

  useEffect(() => {
    let alive = true;
    void loadModels()
      .then((list) => {
        if (alive) setModels(list);
      })
      .catch(() => {
        // 目录拉取失败时选择器不出现（各入口提交时会给出更准确的原因）
        if (alive) setModels([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  // 选择：记忆值 → 默认（第一个可用）
  useEffect(() => {
    const remembered = readSelectedModelId(capability);
    const rememberedModel = remembered
      ? candidates.find((model) => model.id === remembered && model.available)
      : null;
    const fallback = candidates.find((model) => model.available) ?? null;
    setSelectedId(rememberedModel?.id ?? fallback?.id ?? '');
  }, [capability, candidates]);

  // 同页其它选择器改选时同步（如工作台与工具页同时打开）
  useEffect(
    () =>
      subscribeModelSelection(() => {
        const remembered = readSelectedModelId(capability);
        // 只跟随本目录里真实可用的模型：别的页面可能存了一个已下架 / 无线路的 id
        if (remembered && candidates.some((model) => model.id === remembered && model.available)) {
          setSelectedId(remembered);
        }
      }),
    [capability, candidates],
  );

  /**
   * 报价：参数或模型变化后重算，400ms 防抖；结果只回传给提交区价签。
   *
   * 指纹必须与调用方的「报价是否过期」判据同源：统一由 `quoteFingerprintOf` 拼出。
   */
  const optionsKey = quoteOptionsKey(options);
  const quoteFingerprint = quoteFingerprintOf(capability, selectedId, options);
  useEffect(() => {
    onQuoteFingerprintChangeRef.current?.(quoteFingerprint);
    setRecord(null);
    onQuoteChangeRef.current?.(null);
    if (!selectedId || !options) {
      return;
    }
    let alive = true;
    const timer = window.setTimeout(() => {
      /*
       * 报价按「能力 id + 模型分组」：售价在能力级，切换线路不改价；
       * 报价与建任务共用同一份能力定价。
       */
      const quoteModel = candidates.find((model) => model.id === selectedId);
      modelsApi
        .quote(capability, quoteModel?.modelKey ?? selectedId, { options })
        .then((result) => {
          if (!alive) return;
          const credits =
            result.quote.amountMicrocredits === null
              ? null
              : Number(toCredits(result.quote.amountMicrocredits));
          if (credits === null) {
            setRecord(null);
          } else {
            setRecord({ credits, fingerprint: quoteFingerprint });
          }
          onQuoteChangeRef.current?.(credits);
        })
        .catch(() => {
          if (!alive) return;
          setRecord(null);
          onQuoteChangeRef.current?.(null);
        });
    }, 400);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
    // optionsKey 是 options 的稳定序列化，直接依赖对象会在每次渲染重发请求；
    // candidates 变化（目录加载完成）时也必须重算报价。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, capability, optionsKey, candidates, quoteFingerprint]);

  const selected = candidates.find((model) => model.id === selectedId) ?? null;

  useEffect(() => {
    onModelChangeRef.current?.(selected);
  }, [selected]);

  const select = useCallback(
    (modelId: string) => {
      setSelectedId(modelId);
      writeSelectedModelId(capability, modelId);
    },
    [capability],
  );

  /*
   * 参数一变、新报价未回来时，上一份报价仍躺在 state 里：`ready` 必须同时比对
   * 报价请求时的指纹与当下指纹，否则按钮会在「参数已换、价格还是旧的」窗口里可点。
   */
  const ready =
    record !== null && Boolean(selected?.available) && record.fingerprint === quoteFingerprint;

  return {
    candidates,
    selectedId,
    selected,
    fingerprint: quoteFingerprint,
    quote: ready ? (record?.credits ?? null) : null,
    ready,
    select,
  };
}
