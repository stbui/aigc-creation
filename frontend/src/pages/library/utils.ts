/**
 * 素材库页面的纯函数与外部工具入口 —— 目录内文件的唯一外部工具来源。
 *
 * 约定: `library/` 下的文件不从 `src/lib/*` 直接取东西, 一律经由本文件 ——
 * 日期分组、能力名与下载扩展名集中可见, 换实现只改一处。
 * 目录内新增外部工具引用时在这里补一行 re-export。
 */

import type { AssetDatePreset } from './constants';

/** 上传前的图片格式校验, 与后端解码白名单同源 */
export { isSupportedImageFile } from '../../lib/constants';
/**
 * 素材下载：签名地址失效时按 `assetId` 刷新一次并重试。
 *
 * 素材卡的封面是缩略图签名，用户在页面停留超过签名有效期后再点下载，
 * 渲染期抓到的地址已 403 —— 必须交给这个工具现取。
 *
 * 视频体积大，不走 blob；用 `resolveDownloadUrl` 验一次地址、失效则换新签名，
 * 再交给浏览器流式下载。
 */
export {
  downloadAsset,
  downloadBatch,
  resolveDownloadUrl,
  triggerDownload,
} from '../../lib/download';
/**
 * 多选打包下载。
 *
 * 后端签名地址有有效期；`downloadUrlsAsZip` 会对每条先 `resolveDownloadUrl`
 * 验签、过期按 `assetId` 换签再拉，单张失败不中断整包。
 */
export { downloadUrlsAsZip } from '../../lib/zip';
/** 能力 id → 展示名 / 工具页路径 */
export { capabilityName, toolPath } from '../../lib/capabilities';
/**
 * 扩展名 / 文件名口径唯一来源（mime 与裸扩展名统一处理）。
 *
 * `assetExtension` 保留旧名（既有调用方与用例按它取扩展名），实现直接是
 * `domain/media.mediaExtension`：后端 `format` 是 mime，旧本地实现会把
 * `image/png` 原样拼进文件名。
 */
export {
  buildDownloadName,
  mediaExtension,
  mediaExtension as assetExtension,
} from '../../domain/media';

/** 日期分组：今天 / 昨天 / 近 7 天 / 更早。按本地时区切日，与作品页的日期筛选同口径 */
export function dateBucket(iso: string): { key: string; label: string; sort: number } {
  const ts = new Date(iso).getTime();
  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  const today = midnight.getTime();
  if (ts >= today) return { key: 'today', label: '今天', sort: 0 };
  if (ts >= today - 86400000) return { key: 'yesterday', label: '昨天', sort: 1 };
  if (ts >= today - 6 * 86400000) return { key: 'week', label: '近 7 天', sort: 2 };
  return { key: 'earlier', label: '更早', sort: 3 };
}

/** 本地时区 `YYYY-MM-DD`；后端 `from` / `to` 都是日期语义，两端各含当天整天 */
export function toDayString(value: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}

/**
 * 日期档位 → 后端 `from` / `to` 查询值（本地时区日期串）。
 *
 * 与 `dateBucket` 同一套切日口径：近 7 天 = 今天往前 6 天到今天的 7 个自然日。
 * 后端 `assets.service.ts` 的 `parseDayStart` / `parseDayEnd` 把两端展开为
 * 当天 00:00 与 23:59:59.999，因此这里只传日期、不传时刻。
 */
export function datePresetRange(
  preset: AssetDatePreset,
  customRange: [string, string],
  now = new Date(),
): { from?: string; to?: string } {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (preset === 'today') {
    const day = toDayString(midnight);
    return { from: day, to: day };
  }
  if (preset === 'yesterday') {
    const day = toDayString(new Date(midnight.getTime() - 86400000));
    return { from: day, to: day };
  }
  if (preset === '7d') {
    return {
      from: toDayString(new Date(midnight.getTime() - 6 * 86400000)),
      to: toDayString(midnight),
    };
  }
  if (preset === 'custom') {
    const from = customRange[0] || undefined;
    const to = customRange[1] || undefined;
    return { from, to };
  }
  return {};
}

/**
 * 多选打包下载的文件名：`素材库-<时间戳>.zip`。
 *
 * 时间戳取本地时区 `YYYYMMDDHHmmss`，同一天多次下载不会互相覆盖 ——
 * 与 SKU / 复刻结果按自然日命名不同，素材库是高频动作，按秒区分更实用。
 */
export function libraryZipFilename(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp =
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}` +
    `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return `素材库-${stamp}.zip`;
}

/**
 * 下载文件名扩展名；跟真实格式走，缺省 png。
 *
 * 名字保持旧导出（`page.tsx` 与既有调用方），实现是上方的
 * `domain/media.mediaExtension` 别名。
 */

/** 空态文案：标题 / 说明 / 行动按钮文案 */
export interface EmptyStateCopy {
  title: string;
  description: string;
  action: string;
}

/**
 * 空态不是一种状态：游客、真实空库、筛选无结果显示不同的原因与下一步。
 *
 * 2026-11-12 从 `page.tsx` 抽成纯函数 —— 文案分支与页面状态无关，只取决于
 * 「是否登录 / 是否停在某个项目 / 是否有筛选」。
 */
export function buildEmptyStateCopy(args: {
  loggedIn: boolean;
  activeProjectName: string | null;
  hasFilters: boolean;
}): EmptyStateCopy {
  if (!args.loggedIn) {
    return {
      title: '登录后管理素材',
      description: '上传图片或生成图片后，可在这里统一筛选、预览和下载。',
      action: '登录并上传',
    };
  }
  if (args.activeProjectName) {
    return {
      title: `「${args.activeProjectName}」还没有素材`,
      description: '把素材上传到这个项目，或在批量操作中把已有素材移动过来。',
      action: '上传到该项目',
    };
  }
  if (args.hasFilters) {
    return {
      title: '没有符合条件的素材',
      description: '换个来源、创作工具或分组条件试试。',
      action: '清除筛选',
    };
  }
  return {
    title: '还没有本地上传的素材',
    description: '上传图片后，可在这里统一筛选、预览和下载。',
    action: '上传素材',
  };
}
