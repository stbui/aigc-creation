/**
 * 媒体领域纯函数 —— 扩展名、下载文件名、模态推导。
 *
 * 收敛背景：此前「`format` → 扩展名」在 `components/BatchResultList` /
 * `components/batchResult` / `components/ToolHistoryPane` / `pages/library` /
 * `pages/works` / `pages/shoppable-carousel` / `pages/multi-image-fusion`
 * 各写一份，且**对 mime 的处理是错的**：后端 `Asset.format` 存的是完整 mime
 * （`backend/src/assets/assets.service.ts` 的 `format: contentType`、
 * `backend/src/model/tasks/task-media.service.ts` 的产出落盘），旧实现只去掉
 * 前导点，于是 `image/png` 会原样落进文件名，得到 `x-1a2b3c.image/png`；
 * `video/mp4` 同理。
 *
 * 唯一口径放在这里；任何页面需要扩展名都从这里取，不再本地 `.split('.').pop()`。
 */

import type { MediaModality } from './types';

/**
 * mime → 扩展名。只登记本仓真实会产出的类型（图像 / 视频两类容器）。
 *
 * 未知 mime 回落到 subtype（`image/heic` → `heic`），纯未知回落到 fallback。
 */
const MIME_EXTENSION: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'video/x-msvideo': 'avi',
};

/**
 * 真实格式 → 下载扩展名（小写、不带点）。
 *
 * 三条分支是刻意分开的：
 *   1. **mime**（含 `/`）：查表；未登记时取 subtype 去掉 `x-` / `vnd.` 前缀；
 *   2. **裸扩展名**（`jpeg` / `png`）：原样返回 —— 存量页面与单测按裸名断言
 *      （`pages/product-kit/__tests__/utils.test.ts` 期望 `.jpeg`），这里改写
 *      会让同一份产出出现两种后缀；
 *   3. 空值 / 只有点：给 fallback（图像缺省 `png`，不猜 `jpg`）。
 */
export function mediaExtension(format?: string | null, fallback = 'png'): string {
  const raw = String(format ?? '')
    .trim()
    .toLowerCase()
    .replace(/^\.+/, '');
  if (!raw) return fallback;
  if (!raw.includes('/')) return raw.replace(/\s+/g, '') || fallback;

  const mime = raw.split(';')[0].trim();
  const hit = MIME_EXTENSION[mime];
  if (hit) return hit;
  const subtype = mime.split('/')[1]?.trim();
  if (!subtype) return fallback;
  const cleaned = subtype.replace(/^(x-|vnd\.)/, '').replace(/\+.*$/, '');
  return cleaned || fallback;
}

/**
 * 从 URL 上取扩展名（厂商直链常常没有后缀，此时给 fallback）。
 *
 * 用于只有 URL、没有 `format` 字段的场合（多图融合的下载按钮）。
 * 只接受 1–5 位纯字母数字，避免把 `?v=1` 或签名路径段当成扩展名。
 */
export function urlExtension(url?: string | null, fallback = 'png'): string {
  const path = String(url ?? '').split(/[?#]/)[0];
  const name = path.split('/').pop() ?? '';
  const dot = name.lastIndexOf('.');
  if (dot <= 0 || dot === name.length - 1) return fallback;
  const ext = name.slice(dot + 1).toLowerCase();
  return /^[a-z0-9]{1,5}$/.test(ext) ? ext : fallback;
}

/**
 * 文件名片段清洗：只替换路径分隔与 Windows 保留字符。
 *
 * 刻意**不替换空格** —— 旧实现（素材库 / 作品页 / 批次下载）都保留空格，
 * 这里改动会让同一张图的下载文件名换样；路径不安全字符才是必须处理的。
 */
export function safeFileSegment(value: string | null | undefined): string {
  return String(value ?? '')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .trim();
}

/**
 * 下载文件名：`<prefix>-<label>-<id 尾 6 位>.<扩展名>`，空片段自动跳过。
 *
 * 与三处既有拼法逐字一致（`batchResult.downloadFileName` /
 * `BatchResultList.downloadName` / `library`、`works` 的内联拼装），
 * 只把「扩展名怎么来」换成 `mediaExtension`。
 */
export function buildDownloadName(parts: {
  prefix: string;
  format?: string | null;
  label?: string | null;
  id?: string | null;
  /** 取 id 末尾几位；素材库 / 作品页用 6 */
  idTail?: number;
  /** 无格式时的扩展名 */
  fallbackExtension?: string;
}): string {
  const segments = [
    safeFileSegment(parts.prefix),
    parts.label ? safeFileSegment(parts.label) : '',
    parts.id ? safeFileSegment(parts.id.slice(-(parts.idTail ?? 6))) : '',
  ].filter(Boolean);
  const base = segments.join('-') || 'download';
  return `${base}.${mediaExtension(parts.format, parts.fallbackExtension ?? 'png')}`;
}

/**
 * 由格式推导模态。
 *
 * ⚠️ 只用于**没有 modality 字段**的投影（素材列表只给 format）。任务产出
 * 自带 modality，直接用它 —— 产出形态是文件的真实形态，不该由「当初打算
 * 产出什么」反推。缺省按图片，不能反过来（缺省当视频会让存量图像全白屏）。
 */
export function modalityOfFormat(format?: string | null): MediaModality {
  return String(format ?? '')
    .trim()
    .toLowerCase()
    .startsWith('video/')
    ? 'video'
    : 'image';
}

/**
 * 仅含「地址 → 素材 id」映射的最小子集，避免依赖传输层 DTO。
 *
 * 两种来源并存：上传位 / 模板 / 历史记录用 `id`，`useToolTask` 的产出
 * （`ToolResult`，见 `components/toolShellTypes.ts`）只有 `assetId`、没有 `id`。
 * 两者都认，否则「预览当前产出」会漏掉 assetId。
 */
interface AssetLikeWithUrl {
  id?: string | null;
  assetId?: string | null;
  url?: string | null;
}

/**
 * 按可显示地址反查素材 id。
 *
 * 几处「传 URL 给预览」的入口（上传位 / 结果卡 / SKU 缩略图）手上只有地址，
 * 但查看器需要素材 id 才能在签名过期（410 / 40104）后换一次新地址。候选列表
 * 默认依次取上传位、当前产出、历史产出。
 *
 * 候选取 `id ?? assetId`：上传位 / 模板用 `id`，`ToolResult` 产出用 `assetId`。
 *
 * 查不到时回落 `url` 本身（保持既有调用点语义，不改成空串）：静态资源
 * （模板预览等）没有素材记录，凭它刷新签名只会拿到一次失败结果，调用方
 * 停在失败态，不会把地址换错。
 */
export function assetIdForUrl(
  url: string | null | undefined,
  candidates: readonly (AssetLikeWithUrl | null | undefined)[] = [],
): string {
  if (!url) return '';
  for (const candidate of candidates) {
    if (candidate?.url !== url) continue;
    const assetId = candidate.id ?? candidate.assetId;
    if (assetId) return assetId;
  }
  return url;
}
