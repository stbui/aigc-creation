import {
  BRIEF_MAX,
  MAX_COUNT,
  MIN_COUNT,
  MODEL_DESC_MAX,
  PHOTO_CONTROLS,
  PRODUCT_MAX,
  REFERENCE_MAX,
  STYLE_PRESETS,
  type ModelMode,
  type VirtualTryonForm,
} from './constants';

export interface ValidationInput {
  productCount: number;
  referenceCount: number;
  mode: ModelMode;
  brief: string;
  modelDescription: string;
  count: number;
  ratio: string;
  resolution: string;
}

export interface ValidationErrors {
  product?: string;
  reference?: string;
  brief?: string;
  modelDescription?: string;
  count?: string;
  ratio?: string;
  resolution?: string;
}

export interface ValidationResult {
  ok: boolean;
  errors: ValidationErrors;
}

/**
 * 表单校验（纯函数）。
 *
 * 图片数量与角色来自上传状态，其余来自表单；提交按钮与测试共用同一份判据，
 * 避免「页面能点、后端拒」或测试按实现反推。
 */
export function validateVirtualTryon(input: ValidationInput): ValidationResult {
  const errors: ValidationErrors = {};

  if (input.productCount < 1) {
    errors.product = '请至少上传 1 张商品图';
  } else if (input.productCount > PRODUCT_MAX) {
    errors.product = `商品图最多 ${PRODUCT_MAX} 张`;
  }

  if (input.mode === 'reference') {
    if (input.referenceCount < 1) {
      errors.reference = '参考模特模式需要上传 1 张模特参考图';
    } else if (input.referenceCount > REFERENCE_MAX) {
      errors.reference = `模特参考图最多 ${REFERENCE_MAX} 张`;
    }
  }

  if (input.brief.length > BRIEF_MAX) {
    errors.brief = `商品卖点最多 ${BRIEF_MAX} 字`;
  }
  if (input.modelDescription.length > MODEL_DESC_MAX) {
    errors.modelDescription = `模特与场景描述最多 ${MODEL_DESC_MAX} 字`;
  }
  if (!Number.isFinite(input.count) || input.count < MIN_COUNT || input.count > MAX_COUNT) {
    errors.count = `生成张数需在 ${MIN_COUNT}–${MAX_COUNT} 张之间`;
  }
  if (!input.ratio) {
    errors.ratio = '请选择生成比例';
  }
  if (!input.resolution) {
    errors.resolution = '请选择分辨率';
  }

  return { ok: Object.keys(errors).length === 0, errors };
}

/** 张数收敛到页面区间；非法输入回到下界 */
export function clampCount(value: number): number {
  if (!Number.isFinite(value)) return MIN_COUNT;
  return Math.min(MAX_COUNT, Math.max(MIN_COUNT, Math.round(value)));
}

export function styleLabel(style: VirtualTryonForm['style']): string {
  return STYLE_PRESETS.find((item) => item.value === style)?.label ?? style;
}

export function modeLabel(mode: ModelMode): string {
  return mode === 'smart' ? '智能模特' : '参考模特图';
}

export interface QuoteLabelInput {
  capabilityLoading: boolean;
  capabilityMissing: boolean;
  capabilityBlocked: boolean;
  unitCost: number | null;
  modelQuote: number | null;
  count: number;
}

/**
 * 价签文案。能力未注册时明确写「计费待后端接入」，不显示 0 元或假价格。
 */
export function quoteLabelOf({
  capabilityLoading,
  capabilityMissing,
  capabilityBlocked,
  unitCost,
  modelQuote,
  count,
}: QuoteLabelInput): string | null {
  if (capabilityLoading) return null;
  if (capabilityMissing) return '计费待后端接入';
  if (capabilityBlocked) return null;

  const unit = modelQuote ?? unitCost;
  if (unit == null) return null;
  const total = unit * Math.max(count, 1);
  if (total === 0) return '免费';
  return modelQuote == null ? `本次消耗 ${total} 积分` : `本次约 ${total} 积分（按所选模型）`;
}

export interface SummaryItem {
  label: string;
  value: string;
}

/** 右栏「本次配置」摘要：只读当前表单，不生成任何假结果。 */
export function summaryOf(
  form: VirtualTryonForm,
  productCount: number,
  referenceCount: number,
): SummaryItem[] {
  const overridden = PHOTO_CONTROLS.filter((control) => form[control.key] !== 'main').length;

  return [
    { label: '商品图', value: `${productCount}/${PRODUCT_MAX}` },
    { label: '模特模式', value: modeLabel(form.mode) },
    {
      label: '模特参考',
      value: form.mode === 'reference' ? `${referenceCount}/${REFERENCE_MAX}` : '无需上传',
    },
    { label: '商品卖点', value: form.brief.trim() ? '已填写' : '未填写' },
    { label: '画面取向', value: styleLabel(form.style) },
    {
      label: '生成格式',
      value: `${form.ratio} · ${form.count} 张 · ${form.resolution.toUpperCase()}`,
    },
    {
      label: '摄影控制',
      value: `${overridden} 项自定义 / 共 ${PHOTO_CONTROLS.length} 项`,
    },
  ];
}

