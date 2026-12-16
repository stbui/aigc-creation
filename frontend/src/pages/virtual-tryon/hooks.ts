import { useCallback, useMemo, useState } from 'react';

import { useImageUpload, type UploadedImage } from '../../hooks/useImageUpload';
import { useToolDraft } from '../../hooks/useToolDraft';
import { useApp } from '../../ui';

import { promptToolsApi } from './api';
import { DEFAULT_FORM, PRODUCT_MAX, REFERENCE_MAX } from './constants';
import { summaryOf, validateVirtualTryon } from './utils';

export type { UploadedImage } from '../../hooks/useImageUpload';

type WritingTarget = 'brief' | 'model';

const BRIEF_INSTRUCTION =
  '请根据这张商品图，用中文写商拍商品卖点与要求，尽量包含产品名称、核心卖点、适用人群、期望场景、具体参数、商品品类、有袖或无袖、面料家族、拼接、抽褶、肩带、领型、图上可见的拉链或袢带；如有下装，说明裤型或裙型、长度、腰头、满印花色或纯色及颜色名。只描述图片中可确认的信息，不要编造附件或看不见的细节。';
const MODEL_INSTRUCTION =
  '请只描述模特身份、身材、姿态与场景，用中文分行列出；不要写商品面料、领型和款式细节。';

export function useVirtualTryon() {
  const { modal } = useApp();
  const [form, setField, getForm] = useToolDraft(() => DEFAULT_FORM);
  const product = useImageUpload({ max: PRODUCT_MAX, noun: '商品图' });
  const reference = useImageUpload({ max: REFERENCE_MAX, noun: '模特参考图' });
  const [writing, setWriting] = useState<WritingTarget | null>(null);

  const validation = useMemo(
    () =>
      validateVirtualTryon({
        productCount: product.images.length,
        referenceCount: reference.images.length,
        mode: form.mode,
        brief: form.brief,
        modelDescription: form.modelDescription,
      }),
    [product.images.length, reference.images.length, form.mode, form.brief, form.modelDescription],
  );

  const confirmReplace = useCallback(
    (target: WritingTarget) => {
      const field = target === 'brief' ? 'brief' : 'modelDescription';
      if (!getForm()[field].trim()) return Promise.resolve(true);
      return modal.confirm({
        title: target === 'brief' ? '替换商品卖点？' : '替换额外描述？',
        content: 'AI 帮写会覆盖当前已填写的内容。',
        okText: '替换',
        cancelText: '取消',
      });
    },
    [getForm, modal],
  );

  const write = useCallback(
    async (target: WritingTarget, source: UploadedImage | undefined, emptyHint: string) => {
      if (!source?.id) throw new Error(emptyHint);
      setWriting(target);
      try {
        const { text } = await promptToolsApi.imageToPrompt(
          source.id,
          target === 'brief' ? BRIEF_INSTRUCTION : MODEL_INSTRUCTION,
        );
        const content = text?.trim();
        if (!content) throw new Error('这次没有生成可用内容，请重试。');
        return content;
      } finally {
        setWriting(null);
      }
    },
    [],
  );

  const writeBrief = useCallback(
    () => write('brief', product.images[0], '请先上传商品图再使用 AI 帮写。'),
    [product.images, write],
  );
  const writeModel = useCallback(
    () =>
      write(
        'model',
        form.mode === 'reference' ? reference.images[0] : product.images[0],
        form.mode === 'reference'
          ? '请先上传模特参考图再使用 AI 帮写。'
          : '请先上传商品图再使用 AI 帮写。',
      ),
    [form.mode, reference.images, product.images, write],
  );

  return {
    form,
    setField,
    product,
    reference,
    errors: validation.errors,
    ai: {
      writing,
      writeBrief,
      writeModel,
      confirmReplaceBrief: () => confirmReplace('brief'),
      confirmReplaceModel: () => confirmReplace('model'),
    },
    summary: summaryOf(form, product.images.length, reference.images.length),
  };
}

export type VirtualTryonController = ReturnType<typeof useVirtualTryon>;
