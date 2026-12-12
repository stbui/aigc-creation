/**
 * 营销首页的常量、类型与静态数据。
 *
 * 约定: `landing/` 下的文件不散落各自的常量, 一律从本文件取;
 * 目录内新增常量时在这里补一行, 便于一眼看全这一页的写死文案与素材清单。
 *
 * 能力清单与可见性一律读后端接口 —— 页面不写死任何价格或能力数量。
 */

/** 修图工具入口（底部百艺卷的候选清单，按运行时可见性过滤） */
export interface ToolEntry {
  label: string;
  icon: string;
  to: string;
  capability: string;
}

/** 8 个常用修图工具, 一屏内完成选择 */
export const TOOL_ENTRIES: ToolEntry[] = [
  { label: '局部重绘', icon: 'm_jbch', to: '/local-redraw', capability: 'local_redraw' },
  { label: '一键抠图', icon: 'm_bjxc', to: '/background-remove', capability: 'matting' },
  { label: '去除水印', icon: 'm_qcsy', to: '/watermark-remove', capability: 'remove_watermark' },
  { label: '产品精修', icon: 'm_cpjx', to: '/product-retouch', capability: 'enhance' },
  { label: '图片翻译', icon: 'm_tpfy', to: '/image-translate', capability: 'image_translate' },
  { label: '智能扩图', icon: 'm_znkt', to: '/image-expand', capability: 'expand' },
  { label: '商品换色', icon: 'm_sphs', to: '/product-recolor', capability: 'recolor' },
  { label: '旋转角度', icon: 'm_jdxz', to: '/rotate-angle', capability: 'rotate' },
];