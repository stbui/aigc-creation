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
