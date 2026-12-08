/**
 * 媒体领域入口。
 *
 * 页面与 adapter 一律从 `domain/media` 取类型与纯函数，
 * 不从内部文件名取 —— 后续拆分（下载端口、签名刷新）不牵动调用方。
 */
export type { MediaAssetLike, MediaCompare, MediaModality, MediaRef } from './types';
export {
  assetIdForUrl,
  buildDownloadName,
  mediaExtension,
  modalityOfFormat,
  safeFileSegment,
  urlExtension,
} from './media';
