/**
 * 目标站表单 1:1 复刻的数据模型。
 *
 * 这些 schema 只描述表单字段、选项、默认值与上传参数，由页面在本地维护交互状态；
 * 不携带接口、任务、模型或计费调用。生成动作只做本地校验，不建单。
 */

export type SchemaValue = string | string[] | boolean | number;
export type SchemaValues = Record<string, SchemaValue>;

/** 条件显隐 / 禁用：按同工具内字段的 label 或 id 引用当前值。 */
export interface SchemaCondition {
  field: string;
  values: string[];
}

export interface SchemaOption {
  label: string;
  desc?: string;
  image?: string;
  /** 色块颜色（如商品底色）。 */
  color?: string;
  /** 模板分类等分组筛选用。 */
  group?: string;
}

export type SchemaFieldKind =
  | 'pills'
  | 'tabs'
  | 'cards'
  | 'tiles'
  | 'swatches'
  | 'langs'
  | 'ratio'
  | 'select'
  | 'switch'
  | 'text'
  | 'textarea'
  | 'number'
  | 'stepper'
  | 'mask'
  | 'color';

export interface SchemaField {
  id: string;
  kind: SchemaFieldKind;
  label: string;
  required?: boolean;
  multiple?: boolean;
  allowDeselect?: boolean;
  maxSelect?: number;
  /** 单选卡片 / 图块的已选计数单位，如「档」。 */
  countUnit?: string;
  options?: SchemaOption[];
  defaultValue?: SchemaValue;
  placeholder?: string;
  maxLength?: number;
  min?: number;
  max?: number;
  step?: number;
  desc?: string;
  hint?: string;
  /** 带 {value} 占位的动态提示。 */
  hintTemplate?: string;
  quick?: number[];
  /** select 的候选项；未提供时使用 options。 */
  choices?: string[];
  /** 条件显隐 / 禁用（按字段 label 引用控制字段）。 */
  visibleWhen?: SchemaCondition;
  disabledWhen?: SchemaCondition;
  /** 卡片选项按同工具内另一字段（label）过滤，如模板分类。 */
  filterBy?: string;
  /** 级联选项：控制字段的每个取值对应一组可选标签。 */
  cascade?: { control: string; map: Record<string, string[]> };
  /** 点击「AI 帮写」时本地填入的示例文案；不调用任何模型接口。 */
  aiWrite?: string;
  /** AI 帮写是否要求先上传素材（默认 true，目标站多数文本域如此）。 */
  aiWriteNeedsUpload?: boolean;
  /** 文本域显示「恢复默认」按钮，可回填 defaultValue。 */
  restoreDefault?: boolean;
  /** 选择比例后同步宽高字段（如无损改尺寸的预设尺寸）。 */
  ratioPreset?: { width: string; height: string; base?: number };
}

export interface SchemaUpload {
  id: string;
  label: string;
  required?: boolean;
  min?: number;
  max: number;
  tips: string[];
  samples: { name: string; url: string }[];
  description?: string;
  picker?: 'model' | 'face';
  visibleWhen?: SchemaCondition;
  /** 需要嵌在某个配置分区内渲染时，填该分区标题；不填则固定在上传区顶部。 */
  section?: string;
}

export interface SchemaSection {
  id: string;
  title?: string;
  required?: boolean;
  hint?: string;
  fields: SchemaField[];
  /** 至少填写其中一项（如商品尺寸的长 / 宽 / 高）。 */
  requireOneOf?: string[];
  visibleWhen?: SchemaCondition;
  /** 折叠分组（如「更多设置」抽屉），summary 为收起时展示的摘要。 */
  collapsible?: boolean;
  summary?: string;
  /** 摘要中动态展示的字段 label 列表。 */
  summaryFields?: string[];
}

export interface SchemaOutputs {
  ratio?: { options: string[]; defaultValue: string };
  count?: { label: string; options: string[]; defaultValue: string };
  model?: { options: string[]; defaultValue: string };
  resolution?: { options: string[]; defaultValue: string };
  totalHint?: string;
}

export interface SchemaTool {
  slug: string;
  title: string;
  help: string;
  /** 目标站表单顶部的创作流程（如素材粘合）。 */
  flow?: { step: number; label: string }[];
  /** 目标站效果示例（before / after），仅在右侧示例区展示。 */
  examples?: { name: string; before: string; after: string }[];
  /** 跨分区的二选一必填（如局部替换的涂选与文字描述）。 */
  requireOneOf?: { labels: string[]; message: string };
  uploads: SchemaUpload[];
  sections: SchemaSection[];
  outputs: SchemaOutputs;
  actionLabel?: string;
  notice?: string;
  /** CTA 右侧的静态点数文案（如「8 点数」「本地·免费」）。 */
  submitCredit?: string;
}

export type SchemaErrors = Record<string, string>;
export type SchemaImages = Record<string, SchemaImage[]>;

export interface SchemaImage {
  id: string;
  name: string;
  url: string;
  sample?: boolean;
}
