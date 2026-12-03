/**
 * 系统设置的类型出口 —— 目录内文件的唯一类型来源。
 *
 * 外部类型（`types/api`）在此统一 re-export，业务文件一律从 `./types` 取；
 * 本目录派生的结构与展示结构也定义于此。新增引用时在这里补一行 re-export。
 */

import type { AdminSettings } from '../../../types/api';

export type { AdminSettings, AdminSettingValue } from '../../../types/api';

/** 一个配置分组（含其全部配置项）。 */
export type AdminSettingGroup = AdminSettings['groups'][number];

/** 单个配置项：控件渲染、草稿与变更摘要共用这一个形状。 */
export type SettingItem = AdminSettingGroup['items'][number];

/** 本页平铺显示的运行时配置分区。`security` 只有说明，不在其中。 */
export type SettingSectionKey = 'system' | 'brand' | 'model' | 'generate' | 'upload' | 'backup';

/** 分区的标题与一句结论式说明。 */
export interface SettingSectionMeta {
  key: SettingSectionKey;
  title: string;
  note: string;
}

/** 保存确认里的「本次变更」一行。 */
export interface SettingChange {
  key: string;
  label: string;
  from: string;
  to: string;
  effect: string;
}
