/**
 * 系统设置的类型出口 —— 目录内文件的唯一类型来源。
 *
 * 外部契约（`types/api`）在此统一 re-export，业务文件一律从 `./types` 取。
 */

import type { LucideIcon } from 'lucide-react';

import type { AdminSettings } from '../../../types/api';

export type {
  AdminSettings,
  AdminSettingsUpdatePayload,
  AdminSettingsUpdateResult,
  AdminSettingImageUpload,
  AdminSettingValue,
} from '../../../types/api';

/** 一个配置分组（含其全部配置项）。 */
export type AdminSettingGroup = AdminSettings['groups'][number];

/** 单个配置项：草稿、控件与变更摘要共用这一个形状。 */
export type SettingItem = AdminSettingGroup['items'][number];

/** 本页承载的运行时配置分区。 */
export type SettingSectionKey = 'brand' | 'system' | 'upload' | 'model' | 'generate' | 'backup';

/** 分类导航与内容区共用的一份分区元数据。 */
export interface SettingsSectionMeta {
  key: SettingSectionKey;
  /** 左侧导航短标签 */
  label: string;
  /** 内容区标题 */
  title: string;
  note: string;
  icon: LucideIcon;
  /** 检索命中的补充关键词（英文键、业务别名） */
  keywords: readonly string[];
}

/** 保存确认里的「本次变更」一行。 */
export interface SettingChange {
  key: string;
  label: string;
  from: string;
  to: string;
  effect: string;
}

/** 单个分区的配置项与状态计数。 */
export interface SectionStats {
  total: number;
  overridden: number;
  dirty: number;
}

export type SectionStatsMap = Record<SettingSectionKey, SectionStats>;

/** 内容区一次渲染的分区：分区元数据 + 当前应展示的配置项。 */
export interface SettingGroupView {
  section: SettingsSectionMeta;
  items: SettingItem[];
}
