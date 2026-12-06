/**
 * 媒体领域类型 —— 产出与素材的**领域视图**，不依赖任何后端 DTO 或传输层。
 *
 * 为什么单独一层：产物在两个地方被消费 —— 页面结果栏（任务快照）与历史 /
 * 素材列表（素材投影）。两者字段名不同、地址字段不同（`signedUrl` 优先），
 * 但下游只关心「我能不能渲染 / 下载 / 判断模态」。本层把这个交集固化成
 * `MediaRef`，DTO 差异全部留在 `src/adapters/media.ts`。
 *
 * 依赖方向：`domain/media` 不 import `lib/api`、`types/api`、`components/**`。
 */

/** 媒体模态。与后端 `modality` 字段一致；缺省按 `image` 处理（见 `modalityOfFormat`）。 */
export type MediaModality = 'image' | 'video';

/**
 * 可直接渲染 / 下载的一份媒体。
 *
 * `url` 必须是**可显示地址**：签名开启时是 `signedUrl`，否则是 `sourceUrl`。
 * 本层不负责拼接 —— 由 adapter 用 `assetSrc()` 解析后传入。
 */
export interface MediaRef {
  /** 产出素材 id（任务 id 不能替代：签名刷新要用它） */
  assetId?: string;
  /** 可显示 / 可下载地址 */
  url: string;
  /** 真实格式，**可能是 mime（`image/png`）也可能是裸扩展名（`png`）** */
  format?: string;
  /** 产出模态；缺省视为图片 */
  modality?: MediaModality;
  width?: number;
  height?: number;
  /** 视频时长（毫秒），只有 video 模态有值 */
  durationMs?: number | null;
}

/**
 * adapter 的输入形状：`Asset` / `TaskOutputAsset` 的公共子集。
 *
 * 刻意只声明**用得到**的字段，避免 domain 认识后端 DTO 的其余部分。
 */
export interface MediaAssetLike {
  id?: string | null;
  sourceUrl?: string | null;
  signedUrl?: string | null;
  format?: string | null;
  modality?: string | null;
  width?: number | null;
  height?: number | null;
  durationMs?: number | null;
}

/** 下载 / 结果比较这类纯展示口径的标签 */
export interface MediaCompare {
  beforeUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
}
