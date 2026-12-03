/**
 * 系统设置的分区表与展示口径。
 *
 * 本目录派生的类型统一从 `./types` 取；纯函数（`displayValue` / `isSettingSectionKey`
 * / `effectForSetting` 等）统一走 `./utils`，此处不放函数 / 请求 / 组件。
 */

import type { SettingSectionMeta } from './types';

/** 系统设置页签；顺序与页面工作流一致。 */
export const SETTINGS_TABS = [
  { value: 'system', label: '系统配置' },
  { value: 'brand', label: '产品品牌' },
  { value: 'model', label: '模型运行' },
  { value: 'generate', label: '冻结退回' },
  { value: 'upload', label: '上传限制' },
  { value: 'backup', label: '自动备份' },
  { value: 'security', label: '安全策略' },
] as const;

/**
 * 运行时配置分区，顺序即页签内容顺序。
 *
 * 每个分区只给一句结论式说明：生效时机落在保存确认里逐项给出（见 `utils.effectForSetting`），
 * 不再在页面右侧单列「生效与影响」。
 */
export const SETTING_SECTIONS: readonly SettingSectionMeta[] = [
  {
    key: 'system',
    title: '系统配置',
    note: '统一日期筛选、时间展示与导出的业务时区。',
  },
  {
    key: 'brand',
    title: '产品品牌',
    note: 'C 端页面、登录页和浏览器标题使用的品牌名称与 Logo；后台管理端不受影响。',
  },
  {
    key: 'model',
    title: '模型运行配置',
    note: '模型任务、中转、超时与账单清扫参数，保存后运行时生效。',
  },
  {
    key: 'generate',
    title: '冻结积分退回',
    note: '确定没有交付的任务，冻结积分是否自动退回。',
  },
  {
    key: 'upload',
    title: '图片上传限制',
    note: '单张图片的大小、像素总量与可用格式。',
  },
  {
    key: 'backup',
    title: '自动备份周期',
    note: '自动备份的执行间隔，不改备份保留份数。',
  },
];

/** 图片格式白名单控件的固定选项；读入时把 jpeg 归一为 jpg。 */
export const IMAGE_FORMAT_OPTIONS = [
  { value: 'jpg', label: 'JPG' },
  { value: 'png', label: 'PNG' },
  { value: 'webp', label: 'WebP' },
] as const;
