/**
 * 浏览器端下载工具。
 *
 * JSON 导出用一次性 object URL：点击后立即 revoke，避免长页面常驻时累积未释放的 blob。
 * 账户中心的个人数据导出与后台渠道配置导出共用这一份，不再各写一份。
 */
export function downloadJson(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

/**
 * 纯链接下载：逐字等价于原各页里的 createElement → href → download → click 四步。
 *
 * 只给无 rel / target / DOM 挂载 / object URL 回收的调用点用。带这些语义的实现
 * 各有安全属性与浏览器兼容考量（例如延迟 revoke 才不会中断下载），保持原样。
 */
export function triggerDownload(url: string, filename: string): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
}
import { assetsApi, toAbsoluteUrl } from './api';
import { isPresignedUrl } from './media-url';

/** 下载素材；签名地址失效时按 assetId 刷新一次 URL 后重试。 */
export async function downloadAsset(
  url: string,
  filename: string,
  assetId?: string,
): Promise<void> {
  if (!assetId) {
    triggerDownload(url, filename);
    return;
  }
  const fetchBlob = async (src: string) => {
    const response = await fetch(src);
    if (!response.ok) throw new Error(`download failed: ${response.status}`);
    return response.blob();
  };
  let blob: Blob;
  try {
    blob = await fetchBlob(url);
  } catch (error) {
    if (!assetId) throw error;
    const asset = await assetsApi.get(assetId);
    const refreshed = toAbsoluteUrl(asset.signedUrl || asset.sourceUrl);
    if (!refreshed) throw error;
    blob = await fetchBlob(refreshed);
  }
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
}

/** 获取可下载 URL；签名失效时按 assetId 刷新一次。 */
export async function resolveDownloadUrl(url: string, assetId?: string): Promise<string> {
  if (!assetId) return url;
  try {
    const response = await fetch(url, { method: 'HEAD' });
    if (response.ok) return url;
  } catch {
    // 继续走素材刷新；无 assetId 时由调用方决定是否回退原 URL。
  }
  if (!assetId) return url;
  const asset = await assetsApi.get(assetId);
  return toAbsoluteUrl(asset.signedUrl || asset.sourceUrl) ?? url;
}

/** 批量下载的单个条目。 */
export interface BatchDownloadItem {
  url: string;
  filename: string;
  /** 素材 id：签名过期时凭它刷新一次地址 */
  assetId?: string;
  /**
   * `direct` 用换签后的地址直链交给浏览器（视频等大文件，不读进内存）；
   * 缺省 `blob` 走 `downloadAsset`，具备完整的刷新重试。
   */
  mode?: 'blob' | 'direct';
}

export interface BatchDownloadOutcome {
  /** 实际触发成功的条目数 */
  ok: number;
  /** 失败条目：文件名 + 原因，供调用方决定提示级别 */
  failed: Array<{ filename: string; error: string }>;
}

/**
 * 批量下载：逐张串行触发，按真实成功 / 失败计数。
 *
 * 旧实现 `forEach + setTimeout` 先发一张一次就无条件播报「已下载 N 张」——
 * 签名过期、CORS 拒绝、素材已删除时用户仍看到成功提示，实际一张都没落盘。
 * 串行 await 才能把失败数出来；条目之间仍保留间隔，避免浏览器把连续下载
 * 当成弹窗批量拦截。
 *
 * 单张失败不中断整批，失败原因回传给调用方。
 */
export async function downloadBatch(
  items: BatchDownloadItem[],
  options: { intervalMs?: number } = {},
): Promise<BatchDownloadOutcome> {
  const intervalMs = options.intervalMs ?? 200;
  const outcome: BatchDownloadOutcome = { ok: 0, failed: [] };
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    if (index > 0 && intervalMs > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, intervalMs));
    }
    try {
      if (item.mode === 'direct') {
        triggerDownload(await resolveDownloadUrl(item.url, item.assetId), item.filename);
      } else {
        try {
          await downloadAsset(item.url, item.filename, item.assetId);
        } catch {
          /*
           * 云端签名地址不带 CORS 头时 blob 拉取会失败 —— 退回直链，不把原本
           * 能下的一次点击变成失败项；但直链也要先验/换签。
           */
          triggerDownload(await resolveDownloadUrl(item.url, item.assetId), item.filename);
        }
      }
      outcome.ok += 1;
    } catch (error) {
      outcome.failed.push({
        filename: item.filename,
        error: error instanceof Error ? error.message : '下载失败',
      });
    }
  }
  return outcome;
}

/**
 * 凭素材 id 换一次新签名（无判定，直接取新地址）。
 *
 * 云端素材的 `sourceUrl` 是写入时的预签名链接，重取素材记录也还是同一条过期
 * 地址；`/assets/:id/url` 按 `storageKey` 重新签名，是唯一能拿到新链接的入口。
 * 本地素材该接口返回 null，回落到素材详情里的签名地址。
 *
 * 视频播放器的 `error` 事件拿不到状态码，无法区分 410 与解码失败；
 * 用户点「重新加载」时直接取一次新地址，比反复重放已过期地址可靠。
 * 取不到（素材被删除 / 网络失败）返回 null，由调用方保持失败态。
 */
export async function refreshAssetSignedUrl(assetId?: string): Promise<string | null> {
  if (!assetId) return null;
  try {
    const { url } = await assetsApi.refreshUrl(assetId);
    if (url) return toAbsoluteUrl(url) ?? null;
  } catch {
    // 云端重签失败时继续走素材详情
  }
  try {
    const asset = await assetsApi.get(assetId);
    return toAbsoluteUrl(asset.signedUrl || asset.sourceUrl) ?? null;
  } catch {
    return null;
  }
}

/**
 * 图片签名刷新（单次）：只有 410（签名过期）或信封错误码 40104（素材签名不可用）
 * 才换新地址；其它失败说明不是签名问题，返回 null 让调用方停在失败态，
 * 避免对着一个真实坏文件反复请求素材接口。
 *
 * 云端素材是预签名地址：过期后 OSS 返回 403 且跨域读不到响应体，
 * 无法按状态码判定，因此直接按 `assetId` 重签。
 */
export async function refreshSignedUrl(url: string, assetId?: string): Promise<string | null> {
  if (!assetId) return null;
  if (!isPresignedUrl(url)) {
    try {
      const response = await fetch(url);
      if (response.status !== 410) {
        let code: unknown;
        try {
          code = (await response.json())?.code;
        } catch {
          code = undefined;
        }
        if (code !== 40104) return null;
      }
    } catch {
      return null;
    }
  }
  return refreshAssetSignedUrl(assetId);
}
