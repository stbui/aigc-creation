/**
 * 万物上身页面的 hooks —— 目录内唯一的 hook 入口。
 *
 * 页面只做参数配置与上传，不提交生成任务：后端尚未注册 `virtual_tryon`
 * 能力，S1 契约也未冻结。这里如实把「能力缺失」作为状态暴露给页面，
 * 不用假结果或假价格填充结果区。
 */

import { useCallback, useMemo, useState } from 'react';

import { useCapabilityRuntime } from '../../hooks/useCapabilityRuntime';
import { useCreditCost } from '../../hooks/useCreditLabel';
import { useImageUpload, type UploadedImage } from '../../hooks/useImageUpload';
import { useToolDraft } from '../../hooks/useToolDraft';
import { useApp } from '../../ui';

import { promptToolsApi } from './api';
import {
  CAPABILITY,
  DEFAULT_FORM,
  PRODUCT_MAX,
  REFERENCE_MAX,
} from './constants';
import { quoteLabelOf, summaryOf, validateVirtualTryon } from './utils';

export type { UploadedImage } from '../../hooks/useImageUpload';

type WritingTarget = 'brief' | 'model';

const MISSING_REASON = '万物上身能力尚未接入：当前可配置参数，暂不可提交生成';

const BRIEF_INSTRUCTION =
  '请根据这张商品图，用中文写一段商拍用的商品卖点与要求，包含品类、面料家族、有袖无袖、图上可见的款式细节与期望场景；不要编造图中没有的附件。';
const MODEL_INSTRUCTION =
  '请只描述模特身份、身材、姿态与场景，用中文分行列出；不要写商品面料、领型和款式细节。';

/** 万物上身页面的全部状态与动作。 */
export function useVirtualTryon() {
  const { message, modal } = useApp();
  const [form, setField, getForm] = useToolDraft(() => DEFAULT_FORM);
  const product = useImageUpload({ max: PRODUCT_MAX, noun: '商品图' });
  const reference = useImageUpload({ max: REFERENCE_MAX, noun: '模特参考图' });

  const capability = useCapabilityRuntime(CAPABILITY);
  const capabilityMissing = !capability.loading && !capability.def;
  const unitCost = useCreditCost(CAPABILITY);
  const [modelQuote, setModelQuote] = useState<number | null>(null);
  const [writing, setWriting] = useState<WritingTarget | null>(null);

  const validation = useMemo(
    () =>
      validateVirtualTryon({
        productCount: product.images.length,
        referenceCount: reference.images.length,
        mode: form.mode,
        brief: form.brief,
        modelDescription: form.modelDescription,
        count: form.count,
        ratio: form.ratio,
        resolution: form.resolution,
      }),
    [
      product.images.length,
      reference.images.length,
      form.mode,
      form.brief,
      form.modelDescription,
      form.count,
      form.ratio,
      form.resolution,
    ],
  );

  const creditLabel = quoteLabelOf({
    capabilityLoading: capability.loading,
    capabilityMissing,
    capabilityBlocked: capability.blocked,
    unitCost,
    modelQuote,
    count: form.count,
  });

  const hint = useMemo(() => {
    if (capabilityMissing) return MISSING_REASON;
    if (capability.blocked) return capability.reason ?? '该能力当前不可提交';
    if (product.images.length === 0) return '请先上传至少 1 张商品图';
    if (form.mode === 'reference' && reference.images.length === 0) {
      return '参考模特模式需要上传 1 张模特参考图';
    }
    if (!validation.ok) return Object.values(validation.errors)[0];
    return undefined;
  }, [
    capabilityMissing,
    capability.blocked,
    capability.reason,
    product.images.length,
    form.mode,
    reference.images.length,
    validation,
  ]);

  const applyGeneratedText = useCallback(
    (target: WritingTarget, content: string) => {
      const field = target === 'brief' ? 'brief' : 'modelDescription';
      const apply = () => {
        setField[field](content);
        const successText =
          target === 'brief'
            ? '已按首张商品图生成卖点'
            : getForm().mode === 'reference'
              ? '已按参考图生成模特描述'
              : '已按商品图生成模特描述';
        message.success(successText);
      };
      if (getForm()[field].trim()) {
        modal.confirm({
          title: target === 'brief' ? '替换商品卖点？' : '替换模特描述？',
          content: 'AI 帮写会覆盖当前已填写的内容。',
          okText: '替换',
          cancelText: '取消',
          onOk: apply,
        });
        return;
      }
      apply();
    },
    [getForm, message, modal, setField],
  );

  const write = useCallback(
    async (target: WritingTarget, source: UploadedImage | undefined, emptyHint: string) => {
      if (!source?.id) {
        message.warning(emptyHint);
        return;
      }
      setWriting(target);
      try {
        const { text } = await promptToolsApi.imageToPrompt(
          source.id,
          target === 'brief' ? BRIEF_INSTRUCTION : MODEL_INSTRUCTION,
        );
        const content = text?.trim();
        if (!content) {
          message.warning('这次没有生成可用内容，请重试');
          return;
        }
        applyGeneratedText(target, content);
      } catch (error) {
        const reason = error instanceof Error ? error.message : '';
        message.error(reason || 'AI 帮写失败，请稍后重试');
      } finally {
        setWriting(null);
      }
    },
    [applyGeneratedText, message],
  );

  const writeBrief = useCallback(
    () => write('brief', product.images[0], '请先上传商品图再使用 AI 帮写'),
    [product.images, write],
  );
  const writeModel = useCallback(
    () =>
      write(
        'model',
        form.mode === 'reference' ? reference.images[0] : product.images[0],
        form.mode === 'reference' ? '请先上传模特参考图再使用 AI 帮写' : '请先上传商品图再使用 AI 帮写',
      ),
    [form.mode, reference.images, product.images, write],
  );

  const submit = useCallback(() => {
    if (!validation.ok) {
      message.warning(Object.values(validation.errors)[0] ?? '请先补全必填项');
      return;
    }
    if (capabilityMissing || capability.blocked) {
      message.warning(capability.reason ?? MISSING_REASON);
      return;
    }
    /*
     * TODO(002): 后端注册 `virtual_tryon` 能力并冻结 `docs/api-contract.md` 后，
     * 在这里接入 generateApi（商品图与参考图分角色提交、幂等键、退款语义）。
     * 在那之前不发起请求，避免把不存在的接口伪装成可用。
     */
    message.info('万物上身生成接口尚未接入，当前配置已保留');
  }, [validation, capabilityMissing, capability.blocked, capability.reason, message]);

  return {
    form,
    setField,
    product,
    reference,
    errors: validation.errors,
    capability: {
      loading: capability.loading,
      blocked: capability.blocked,
      missing: capabilityMissing,
      reason: capability.reason,
    },
    creditLabel,
    hint,
    onSubmit: submit,
    ai: { writing, writeBrief, writeModel },
    onModelQuoteChange: setModelQuote,
    summary: summaryOf(form, product.images.length, reference.images.length),
  };
}

export type VirtualTryonController = ReturnType<typeof useVirtualTryon>;

