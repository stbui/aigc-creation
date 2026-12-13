/**
 * 素材管理的选项表与默认值。
 *
 * `BACKEND_OPTIONS` 同时是存储后端的白名单来源：URL 里的 `backend` 值不在表内
 * 即忽略，避免手工改地址栏把列表打到后端不认识的筛选值。
 */

import type { AdminAssetListResult } from './types';

export type AssetRow = AdminAssetListResult['items'][number];

export const BACKEND_LABEL: Record<string, string> = {
  local: '本地',
  s3: 'S3 对象存储',
  minio: 'MinIO（已下线）',
};

export const BACKEND_OPTIONS = ['local', 's3'].map((value) => ({
  value,
  label: BACKEND_LABEL[value],
}));

export const KIND_OPTIONS = [
  { value: 'original', label: '原始素材' },
  { value: 'generated', label: '生成图片' },
];

export const STATUS_OPTIONS = [
  { value: 'visible', label: '已上架' },
  { value: 'hidden', label: '已下架' },
];

/**
 * 素材上下架状态的标签语义（文案 + 色调），表格、预览与筛选芯片共用。
 *
 * 不进全局 `STATUS_META`：那里的 `visible/hidden` 属于别的状态机语境，素材
 * 语境必须读作「上架 / 下架」。
 */
export const ASSET_STATUS_META = {
  visible: { label: '已上架', tone: 'success' },
  hidden: { label: '已下架', tone: 'warn' },
} as const;

/** 网格适合扫图，一页 60 张 */
export const GRID_PAGE_SIZE = 60;

/** 表格适合查属性，一页 20 行 */
export const TABLE_PAGE_SIZE = 20;

/** 需要删除确认的目标：单张或当前选中集 */
export type AssetDeleteTarget =
  | { kind: 'single'; row: AssetRow }
  | { kind: 'batch'; count: number };

/**
 * 素材取数的查询键根。
 *
 * 列表按已生效条件分段缓存；网格 / 表格是两套页大小，各自一段结果。
 */
export const ASSETS_QUERY_KEY = 'admin-assets';
