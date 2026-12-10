/**
 * 系统设置的分区目录与固定选项。
 *
 * 这里只放展示层元数据；配置项本身、默认值与校验仍由后端 `SETTING_DEFS` 提供。
 */

import {
  Cpu,
  DatabaseBackup,
  ImageUp,
  Palette,
  RotateCcw,
  Settings2,
} from 'lucide-react';

import type { SettingsSectionMeta } from './types';

/** 分类顺序即导航顺序：先品牌与系统，再上传与模型，最后是运行策略与备份。 */
export const SETTINGS_SECTIONS: readonly SettingsSectionMeta[] = [
  {
    key: 'brand',
    label: '产品品牌',
    title: '产品品牌',
    note: 'C 端页面、登录页与浏览器标题使用的名称和 Logo。后台管理端不受影响。',
    icon: Palette,
    keywords: ['brand', 'logo', '名称', '品牌', '标题'],
  },
  {
    key: 'system',
    label: '系统运行',
    title: '系统运行',
    note: '站点地址、会话、限流与后台任务的全局开关。',
    icon: Settings2,
    keywords: ['system', '时区', 'jwt', '限流', 'webhook', '站点'],
  },
  {
    key: 'upload',
    label: '上传限制',
    title: '图片上传限制',
    note: '单张图片的大小上限与素材缩略图策略。',
    icon: ImageUp,
    keywords: ['upload', 'asset', '上传', '图片', '大小', '缩略图', '格式'],
  },
  {
    key: 'model',
    label: '模型运行',
    title: '模型运行',
    note: '任务并发、上游超时、模型中转与账单清扫参数。',
    icon: Cpu,
    keywords: ['model', 'proxy', '并发', '超时', '中转', '账单', '私网'],
  },
  {
    key: 'generate',
    label: '积分退回',
    title: '冻结积分退回',
    note: '没有交付的任务，冻结积分是否自动退回。',
    icon: RotateCcw,
    keywords: ['generate', 'refund', '积分', '退款', '冻结'],
  },
  {
    key: 'backup',
    label: '备份策略',
    title: '自动备份周期',
    note: '自动备份的执行间隔；备份保留份数不在这里调整。',
    icon: DatabaseBackup,
    keywords: ['backup', '备份', '周期', '天'],
  },
];

/** 图片格式白名单控件；读入时把 jpeg 归一为 jpg。 */
export const IMAGE_FORMAT_OPTIONS = [
  { value: 'jpg', label: 'JPG' },
  { value: 'png', label: 'PNG' },
  { value: 'webp', label: 'WebP' },
] as const;
