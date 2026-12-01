import { Maximize2 } from 'lucide-react';

import { Textarea } from '../ui';

export interface ProductDescriptionFieldProps {
  value: string;
  onChange: (value: string) => void;
  onExpand: () => void;
  maxLength: number;
  rows?: number;
}

/** 商品描述编辑器：文本域 + 放大编辑入口；标题行与 AI 分析按钮由外层卡片承担 */
export function ProductDescriptionField({
  value,
  onChange,
  onExpand,
  maxLength,
  rows = 3,
}: ProductDescriptionFieldProps) {
  return (
    <div className={`pk-desc-editor${rows >= 5 ? ' pk-desc-editor-tall' : ''}`}>
      <Textarea
        className="field-sizing-fixed"
        rows={rows}
        maxLength={maxLength}
        value={value}
        placeholder="* 请输入商品描述"
        onChange={(event) => onChange(event.target.value)}
      />
      <button
        type="button"
        className="pk-desc-expand"
        aria-label="放大编辑商品描述"
        title="放大编辑"
        onClick={onExpand}
      >
        <Maximize2 size={14} />
      </button>
    </div>
  );
}
