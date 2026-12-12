/**
 * 缩略图渲染 / 缓存路径 / 写入侧预热 —— 按需生成（中间件）与提前预热（上传、产出落库）共用。
 *
 * 缩略图按尺寸缓存，并支持写入侧预热。纯计算部分在 `thumb-render-core.ts`：
 * worker 线程要复用同一份解码逻辑，这里只加缓存、预热与设置相关内容。
 */
import { promises as fsp } from 'fs';
import type { JimpInstance } from 'jimp';
import { dirname, join } from 'path';
import { SettingsService } from '../common/settings.service';
import { renderThumbFromImage, renderThumbsFromBuffer, type ThumbSpec } from './thumb-render-core';
import { renderThumbsOffThread } from './thumb-worker-pool';

export type { ThumbSpec };
export { renderThumbFromImage, renderThumbsFromBuffer };

/** 素材库导入弹窗（480²，方形裁切）—— 同时被工具页历史面板复用 */
export const PICKER_THUMB: ThumbSpec = { w: 480, h: 480 };
/** 素材库 /library 瀑布流（640 宽、保留比例） */
export const BROWSE_THUMB: ThumbSpec = { w: 640, h: null };

/**
 * 写入侧预热的变体清单。
 *
 * ⚠ 必须与前端 `assetThumbSrc()` 的调用尺寸保持一致：
 *   - `AssetLibraryModal` → 480²
 *   - `ToolHistoryPane` → 480²
 *   - `LibraryAssetCard`（/library 网格） → 640 保留比例
 * 工具页结果卡用 320²，但一次只有几张、且随任务产出即时请求，不预热。
 */
export const WARM_THUMB_SPECS: ThumbSpec[] = [PICKER_THUMB, BROWSE_THUMB];

/** 缓存文件绝对路径；`h=null` 的变体目录名用 `auto`，与中间件解析 query 的规则一致 */
export function thumbCacheFile(uploadsDir: string, key: string, spec: ThumbSpec): string {
  return join(uploadsDir, '.thumbs', `${spec.w}x${spec.h ?? 'auto'}`, `${key}.jpg`);
}

/** 读缓存；不存在 / 读失败一律返回 null，由调用方决定是否重新生成 */
export function readThumbCache(file: string): Promise<Buffer | null> {
  return fsp.readFile(file).catch(() => null);
}

/** 落盘缓存；失败不影响调用方（例如只读部署） */
export async function saveThumbCache(file: string, body: Buffer): Promise<void> {
  await fsp.mkdir(dirname(file), { recursive: true }).catch(() => undefined);
  await fsp.writeFile(file, body).catch(() => undefined);
}

/** 同一张图同一变体正在预热时，不重复排队 */
const warming = new Set<string>();

/**
 * 本地缩略图开关 —— 由系统设置页维护，进程启动期由 SettingsService 加载。
 *
 * 预热必须在开关关闭时**跳过**：关闭态下带 `?w=` 的请求由静态服务直接返回原图，
 * 缓存没有人消费，预热等于为不存在的读者白解码一遍（一张 9MP 照片 1s+）。
 * 设置未加载时使用关闭态，避免在启动异常时意外生成大量缩略图。
 */
function thumbnailsEnabled(): boolean {
  return SettingsService.runtime('asset.thumbnailEnabled', false);
}

/**
 * 写入侧预热：把这张图的缩略图提前算好落盘。
 *
 * ## 用法
 *
 * 上传（`AssetsService.createOriginal`）与产出落库（`task-media.service`）在
 * **已经解码过**这张图之后调用，传 `image` 可省掉一次解码。
 *
 * ## 提示
 *
 * 本函数永不抛错、也不阻塞调用方（返回值只用于测试等待）——
 * 预热失败最多是回到「浏览时按需生成」，不该让上传 / 落库跟着失败。
 */
export async function warmThumbnails(options: {
  uploadsDir: string;
  /** 存储 key，如 `original/202611/xxx.jpg` */
  key: string;
  /** 已解码的位图（上传路径有；产出落库只有 buffer） */
  image?: JimpInstance | null;
  /** 原文件内容；没有 image 时用它解码 */
  source?: Buffer | null;
  specs?: ThumbSpec[];
}): Promise<void> {
  const { uploadsDir, key } = options;
  const specs = options.specs ?? WARM_THUMB_SPECS;
  if (!uploadsDir || !key) return;
  if (!thumbnailsEnabled()) return;

  const targets = specs.map((spec) => ({ spec, file: thumbCacheFile(uploadsDir, key, spec) }));
  if (warming.has(key)) return;
  warming.add(key);
  try {
    const missing: typeof targets = [];
    for (const target of targets) {
      if (!(await readThumbCache(target.file))) missing.push(target);
    }
    if (missing.length === 0) return;

    if (options.image) {
      for (const target of missing) {
        try {
          await saveThumbCache(target.file, await renderThumbFromImage(options.image, target.spec));
        } catch {
          // 单个变体失败忽略
        }
      }
      return;
    }

    if (!options.source) return;
    // 预热在上传/落库请求线程里跑：优先交给 worker，解码不再占主线程
    const rendered =
      (await renderThumbsOffThread(
        options.source,
        missing.map((t) => t.spec),
      )) ??
      (await renderThumbsFromBuffer(
        options.source,
        missing.map((t) => t.spec),
      ));
    for (const { spec, body } of rendered) {
      const file = thumbCacheFile(uploadsDir, key, spec);
      await saveThumbCache(file, body);
    }
  } finally {
    warming.delete(key);
  }
}
