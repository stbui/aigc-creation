/**
 * 我的作品页面的纯函数与外部工具入口 —— 目录内文件的唯一外部工具来源。
 *
 * 约定: `works/` 下的文件不从 `src/lib/*` 直接取东西, 一律经由本文件 ——
 * 能力名 / 模态判定 / 日期切日与任务轮询集中可见。
 */

import type { Modality, Task } from '../../types/api';
import { capabilityById } from '../../lib/capabilities';
import { formatCompactDateTime } from '../../lib/format';
import { mediaExtension } from '../../domain/media';

/** 能力 id → 能力定义 / 展示名 / 工具页路径 */
export { capabilityById, capabilityName, toolPath } from '../../lib/capabilities';
/** 能力清单响应结构（筛选分组从它的 `groups` / `items` 推导） */
export type { CapabilitiesData } from '../../lib/capabilities';
/** 能力运行时状态与任务失败文案 */
export { runtimeOf, taskErrorText } from '../../lib/constants';
/** 轮询到任务终态 (重试链路复用同一份实现) */
export { waitForTask } from '../../lib/poll';
/**
 * 下载工具：`downloadAsset` 在签名地址失效时按 `assetId` 刷新一次并重试；
 * `resolveDownloadUrl` 供 ZIP 打包前把过期地址换成新签名。
 *
 * `triggerDownload` 保留给无 `assetId` 的直链场景（无刷新能力时行为不变）。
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
 * 每条先 `resolveDownloadUrl` 验签、过期按 `assetId` 换签再拉，单张失败不中断
 * 整包；调用方按 `{ packed, failed }` 播报真实结果。
 */
export { downloadUrlsAsZip } from '../../lib/zip';

/** 本地时区的当天零点时间戳 */
/**
 * 是否为对象存储的预签名地址（SigV4 `X-Amz-Signature`）。
 *
 * 云端产出的 `sourceUrl` 是写入时的预签名链接，过期后 OSS 直接 403；
 * 这类地址只能按 `storageKey` 重签，不能用素材详情里存的旧链接替换。
 */
export function isPresignedUrl(url: string | null | undefined): boolean {
  return Boolean(url && /[?&]X-Amz-Signature=/i.test(url));
}

export function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** 切换数组里的某一项：已选则移除，未选则追加。 */
export function toggleInArray<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

/**
 * 任务产出的模态。
 *
 * 优先取产出文件自己的 `modality`（后端按产出的 mime 推导，是文件的真实形态）；
 * 还没产出（生成中 / 失败）时回落能力注册表里的 `modality` —— 否则视频任务在
 * 生成完成前会掉进「图片作品」，用户刚提交完就找不到它了。
 */
export function taskModality(t: Task): Modality {
  return t.outputAsset?.modality ?? capabilityById(t.capability)?.modality ?? 'image';
}

/**
 * 下载文件名扩展名；跟产出真实格式走，缺省按模态兜底。
 *
 * 扩展名解析走 `domain/media.mediaExtension`：后端 `format` 是 mime，旧实现
 * 只去掉前导点，会让 `/works` 下载出 `enhance-x.image/png`。
 */
export function outputExtension(task: Task): string {
  const format = task.outputAsset?.format;
  if (format) return mediaExtension(format);
  return taskModality(task) === 'video' ? 'mp4' : 'jpg';
}

/** 卡片脚注时间：月/日 时:分（本地时区，24 小时制）。无时间时留空，不占位。 */
export function formatCreatedAt(iso: string | null | undefined): string {
  return formatCompactDateTime(iso, { fallback: '' });
}

/**
 * 多选打包文件名：`我的作品-<时间戳>.zip`。
 *
 * 时间戳取本地时区 `YYYYMMDDHHmmss`：作品下载是高频动作，按秒区分避免同日
 * 多次下载互相覆盖（SKU / 复刻结果按自然日命名，场景不同）。
 */
export function worksZipFilename(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp =
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}` +
    `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return `我的作品-${stamp}.zip`;
}
