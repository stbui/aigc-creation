export interface ToolEntry {
  label: string;
  to: string;
  capability: string;
}

export const TOOL_ENTRIES: ToolEntry[] = [
  { label: '局部重绘', to: '/local-redraw', capability: 'local_redraw' },
  { label: '一键抠图', to: '/background-remove', capability: 'matting' },
  { label: '去除水印', to: '/watermark-remove', capability: 'remove_watermark' },
  { label: '产品精修', to: '/product-retouch', capability: 'enhance' },
  { label: '图片翻译', to: '/image-translate', capability: 'image_translate' },
  { label: '智能扩图', to: '/image-expand', capability: 'expand' },
  { label: '商品换色', to: '/product-recolor', capability: 'recolor' },
  { label: '旋转角度', to: '/rotate-angle', capability: 'rotate' },
];
