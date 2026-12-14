import { API_BASE } from './constants';

/**
 * 素材 / 静态资源的可访问地址。
 *
 * 从 `api.ts` 拆出：这里只做 URL 拼接与签名回落，不发请求。
 */

export function toAbsoluteUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (/^https?:\/\//.test(path)) return path;
  return `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
}

/**
 * 素材的**可显示**地址（B5）。
 *
 * 后端开启 ASSET_SIGNING_SECRET 后，`/uploads/*` 需要 HMAC 签名；接口会额外
 * 返回 `signedUrl`。这里优先用它，`signedUrl` 为空（签名未开启）时回落到
 * `sourceUrl` —— 于是同一份前端代码在两种模式下都正确。
 *
 * ⚠ 不要直接用 `sourceUrl` 渲染 `<img>`：签名一旦打开，那里会 403。
 * 服务端内部用途（网关拉参考图、删除磁盘文件）仍应使用 `sourceUrl`。
 */
export function assetSrc(
  asset?: { sourceUrl?: string | null; signedUrl?: string | null } | null,
): string | undefined {
  if (!asset) return undefined;
  return toAbsoluteUrl(asset.signedUrl || asset.sourceUrl);
}

/**
 * 素材**缩略图**地址（列表 / 网格用）。
 *
 * 列表卡片只有 200 多像素，原图常见 1–3.5MB —— 首屏 20 张就是几十 MB。
 * 本地存储的 `/uploads/*` 由后端按 `w` / `h` 生成方形 JPEG 并缓存；
 * 云端存储的缩略图由后端在预签名时带上 `x-oss-process`，接口以 `thumbUrl`
 * 下发 —— 签名地址不能在前端追加参数，否则 SigV4 验签失败。
 *
 * ⚠ 只用于预览。下载 / 查看原图 / 提交给生成链路仍必须用 `assetSrc()`。
 */
export function assetThumbSrc(
  asset?: {
    sourceUrl?: string | null;
    signedUrl?: string | null;
    thumbUrl?: string | null;
    storageBackend?: string | null;
  } | null,
  size = 640,
  /** true = 只限宽、保留原图比例（瀑布流/流式布局用，避免方形裁切） */
  preserveAspect = false,
): string | undefined {
  // 云端缩略图由后端在签名时带上图片处理参数，原样使用
  const cloudThumb = toAbsoluteUrl(asset?.thumbUrl);
  if (cloudThumb) return cloudThumb;
  const src = assetSrc(asset);
  if (!src) return undefined;
  if (asset?.storageBackend === 'local') return appendThumbParams(src, size, preserveAspect);
  // 明确声明了云端后端: 签名地址追加参数会破坏签名, 原样返回
  if (asset?.storageBackend) return src;
  // 未声明后端 (任务接口的 outputAsset 不带该字段): 按 URL 自身判断是否本地 /uploads
  return assetThumbUrl(src, size, preserveAspect);
}

/**
 * 原始 URL 字符串版本的缩略图地址（后端只给 `thumbnailUrl` 等字符串时用）。
 *
 * 与 `assetThumbSrc()` 同一套语义，但无法得知 `storageBackend`，因此按
 * URL 自身判断：只有落在**本地存储 `/uploads/`** 下才追加 `w` / `h`。
 * 云端（S3 / MinIO）签名地址、`data:` / `blob:` 一律原样返回 ——
 * 追加参数会破坏云端签名。
 *
 * ⚠ 只用于 `<img>` 预览。下载 / 查看原图仍必须用 `toAbsoluteUrl()`。
 */
export function assetThumbUrl(
  url?: string | null,
  size = 640,
  preserveAspect = false,
): string | undefined {
  const abs = toAbsoluteUrl(url);
  if (!abs) return undefined;
  // 相对路径由 toAbsoluteUrl 拼接 API_BASE 得到，已确定指向本服务
  const isOwnUploads = abs.startsWith('/uploads/') || abs.startsWith(`${API_BASE}/uploads/`);
  return isOwnUploads ? appendThumbParams(abs, size, preserveAspect) : abs;
}

/**
 * 是否为对象存储的预签名地址（SigV4 `X-Amz-Signature`）。
 *
 * 云端素材的 `sourceUrl` 是写入时的预签名链接，过期后 OSS 直接 403；
 * 这类地址只能按 `storageKey` 重签，不能用素材详情里存的旧链接替换。
 */
export function isPresignedUrl(url?: string | null): boolean {
  return Boolean(url && /[?&]X-Amz-Signature=/i.test(url));
}

function appendThumbParams(src: string, size: number, preserveAspect = false): string {
  return `${src}${src.includes('?') ? '&' : '?'}w=${size}${preserveAspect ? '' : `&h=${size}`}`;
}
