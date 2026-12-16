import {
  BRIEF_MAX,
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
}

export interface ValidationErrors {
  product?: string;
  reference?: string;
  brief?: string;
  modelDescription?: string;
}

export interface ValidationResult {
  ok: boolean;
  errors: ValidationErrors;
}

/**
 * 表单校验（纯函数）。
 *
 * 图片数量与角色来自上传状态，其余来自表单；页面校验与测试共用同一份判据。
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
  return { ok: Object.keys(errors).length === 0, errors };
}

export function styleLabel(style: VirtualTryonForm['style']): string {
  return STYLE_PRESETS.find((item) => item.value === style)?.label ?? style;
}

export function modeLabel(mode: ModelMode): string {
  return mode === 'smart' ? '智能模特' : '参考模特图';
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
    { label: '人物 / 商品结构保真', value: form.preserveStructure ? '已开启' : '未开启' },
    {
      label: '摄影控制',
      value: `${overridden} 项自定义 / 共 ${PHOTO_CONTROLS.length} 项`,
    },
  ];
}

