/**
 * 创作表单（studio）通用类型 —— 后端尚未接入的图片创作页共用一套字段契约。
 */

export interface StudioImage {
  id: string;
  url: string;
  name: string;
}

export interface StudioOption {
  value: string;
  label: string;
  badge?: string;
}

export interface StudioSwatchOption {
  value: string;
  label: string;
  hex: string;
}

export type StudioValue =
  | string
  | string[]
  | StudioImage[]
  | Record<string, string>
  | boolean
  | null;

export type StudioValues = Record<string, StudioValue>;

export interface StudioUploadField {
  kind: 'upload';
  name: string;
  label: string;
  required?: boolean;
  max: number;
  min?: number;
  hint?: string;
}

export interface StudioPillsField {
  kind: 'pills';
  name: string;
  label: string;
  required?: boolean;
  options: StudioOption[];
  default?: string;
  help?: string;
}

export interface StudioMultiPillsField {
  kind: 'multi-pills';
  name: string;
  label: string;
  required?: boolean;
  options: StudioOption[];
  defaults?: string[];
  help?: string;
}

export interface StudioTextField {
  kind: 'text';
  name: string;
  label: string;
  required?: boolean;
  maxLength: number;
  placeholder?: string;
  help?: string;
  rows?: number;
}

export interface StudioRatioField {
  kind: 'ratio';
  name: string;
  label?: string;
  required?: boolean;
}

export interface StudioPhotoControlsField {
  kind: 'photo-controls';
  name: string;
  preserveName: string;
  label?: string;
}

export interface StudioNumbersField {
  kind: 'numbers';
  name: string;
  label: string;
  items: { name: string; label: string; unit?: string }[];
  help?: string;
}

export interface StudioSwatchField {
  kind: 'swatch';
  name: string;
  label: string;
  required?: boolean;
  options: StudioSwatchOption[];
  default?: string;
  help?: string;
}

export interface StudioOutputField {
  kind: 'output';
  name: string;
  countName: string;
  modelName: string;
  resolutionName: string;
  /** 默认张数，缺省 1 */
  defaultCount?: string;
  unitCredits?: number;
}

export type StudioField =
  | StudioUploadField
  | StudioPillsField
  | StudioMultiPillsField
  | StudioTextField
  | StudioRatioField
  | StudioPhotoControlsField
  | StudioNumbersField
  | StudioSwatchField
  | StudioOutputField;

export interface StudioSection {
  id: string;
  no?: string;
  label?: string;
  title: string;
  required?: boolean;
  help?: string;
  fields: StudioField[];
}

export interface StudioFormState {
  values: StudioValues;
  setValue: (name: string, value: StudioValue) => void;
  reset: () => void;
}

export interface StudioEvaluation {
  ok: boolean;
  missing: string[];
}
