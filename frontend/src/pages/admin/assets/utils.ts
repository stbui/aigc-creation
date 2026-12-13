/**
 * 素材管理的纯函数与外部工具入口 —— 目录内文件的唯一外部工具来源。
 */

import { assetThumbUrl, toAbsoluteUrl } from './api';
import type { AssetRow } from './constants';

export { cn } from '~/admin-ui/components/admin';

/** react-query 的错误是 `unknown`；页面只要一段可展示的文案。 */
export function queryErrorMessage(error: unknown, fallback: string): string | null {
  if (!error) return null;
  return error instanceof Error ? error.message : fallback;
}

/** 字节 → 人类可读；实现与后台其余页面同源 */
export { formatDateTime, formatBytes as fmtBytes } from '~/admin-ui/components/admin';
export {
  ALL_DATE_VALUE,
  DATE_PRESET_OPTIONS,
  activeDatePreset,
  dateRangeForPreset,
} from '~/admin-ui/components/admin';

/** MIME → 展示用格式缩写 */
export function fmtFormat(format: string): string {
  return format ? (format.split('/').pop() ?? format).toUpperCase() : '—';
}

/** 素材展示名：功能名称优先，其次按来源区分 */
export function assetLabel(a: AssetRow): string {
  return a.capability ?? (a.kind === 'original' ? '原始素材' : '生成图片');
}

/**
 * 生成信息单行摘要：模型 · 比例 · 画质。
 *
 * 网格卡片一行放不下三项时逐项截断由容器负责；缺项直接跳过，
 * 不输出「—」占位 —— 原始素材没有生成信息，显示空串比显示破折号更干净。
 */
export function generationLine(generation: NonNullable<AssetRow['generation']>): string {
  return [generation.modelName, generation.ratio, generation.quality].filter(Boolean).join(' · ');
}

/**
 * 缩略图 URL —— 复用 lib/api 的 toAbsoluteUrl。
 *
 * 不自己拼：本地路径要加 API_BASE，云端签名 URL 要原样透传，
 * 这两条规则已封装在 toAbsoluteUrl，重写一遍必然漂移。
 */
export const thumbOf = (url: string): string => toAbsoluteUrl(url) ?? url;

/** 列表 / 网格用的方形缩略图；查看大图仍用 thumbOf 的完整地址 */
export const thumbSrc = (url: string, size = 320): string =>
  assetThumbUrl(url, size) ?? thumbOf(url);
