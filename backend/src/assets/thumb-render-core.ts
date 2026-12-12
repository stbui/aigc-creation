/**
 * 缩略图渲染的纯计算部分 —— 只依赖 jimp 与字节校验，**不读设置、不碰 Nest**。
 *
 * 单独成文件的原因：worker 线程里要复用同一套解码/缩放逻辑，而
 * `thumb-render.ts` 会引入 `SettingsService`（间接拉起 Prisma 与 Nest）。
 * 放到 worker 里既拖慢启动，也会让「渲染结果依赖哪个进程」变成隐式状态。
 */

import type { JimpInstance } from 'jimp';
import { Jimp, JimpMime } from 'jimp';
import { deploymentUploadMaxPixels } from '../common/image-formats';
import { detectImageMime, readImageDimensions } from './image-validation';

const JPEG_QUALITY = 78;
/** 只限宽时的额外高度上限：避免极端长图生成超大位图 */
const MAX_AUTO_HEIGHT = 1280;

/** 一个缩略图变体：`h` 为 null 表示只限宽、保留原图比例 */
export interface ThumbSpec {
  w: number;
  h: number | null;
}

/**
 * 按变体规约缩放（就地修改传入的 image）。
 *
 * `h === null`：只限宽等比缩放；`h` 有值：方形裁切（cover）。
 */
function fitSpec(image: JimpInstance, spec: ThumbSpec): void {
  if (spec.h === null) {
    image.resize(
      widthOnlyDimensions(image.bitmap.width, image.bitmap.height, spec.w, MAX_AUTO_HEIGHT),
    );
  } else {
    image.cover({ w: spec.w, h: spec.h });
  }
}

/**
 * 编码 JPEG。透明图先铺白底再合，否则 alpha 会被编码成黑底。
 */
async function encodeJpeg(image: JimpInstance): Promise<Buffer> {
  if (!image.hasAlpha()) {
    return image.getBuffer(JimpMime.jpeg, { quality: JPEG_QUALITY });
  }
  const canvas = new Jimp({
    width: image.bitmap.width,
    height: image.bitmap.height,
    color: 0xffffffff,
  });
  canvas.composite(image, 0, 0);
  return canvas.getBuffer(JimpMime.jpeg, { quality: JPEG_QUALITY });
}

/**
 * 从**已解码**的位图产出一个变体。
 *
 * 内部先 `clone()`：一次解码要产出多个变体，`cover()` / `resize()` 都是就地修改，
 * 不克隆的话第二个变体会拿到已被裁成方形的图。
 */
export async function renderThumbFromImage(image: JimpInstance, spec: ThumbSpec): Promise<Buffer> {
  const target = image.clone();
  fitSpec(target, spec);
  return encodeJpeg(target);
}

/**
 * 解码一次 → 产出多个变体。
 *
 * 返回空数组表示这张图不可解码（视频 / WebP / 损坏 / 超像素上限），调用方应
 * 回落原文件，**不是**报错 —— 与改造前的行为一致。
 */
export async function renderThumbsFromBuffer(
  source: Buffer,
  specs: ThumbSpec[],
): Promise<Array<{ spec: ThumbSpec; body: Buffer }>> {
  const mime = detectImageMime(source);
  if (!mime) return [];
  const dims = readImageDimensions(source, mime);
  // 解码炸弹防护: 与上传侧同一像素上限，超限不解码
  if (!dims || dims.width * dims.height > deploymentUploadMaxPixels()) return [];

  let image: JimpInstance;
  try {
    // jimp 1.x 的 d.ts 里 esm / commonjs 两份声明并存，`read()` 的返回值与
    // `JimpInstance` 会被 TS 判成「同名但不相干」的两个类型；显式收敛即可。
    image = (await Jimp.read(source)) as unknown as JimpInstance;
  } catch {
    return [];
  }

  const out: Array<{ spec: ThumbSpec; body: Buffer }> = [];
  for (const spec of specs) {
    try {
      out.push({ spec, body: await renderThumbFromImage(image, spec) });
    } catch {
      // 单个变体失败不影响其他变体
    }
  }
  return out;
}

/** 只限宽时保持比例；极端长图额外限制高度，避免生成超大位图。 */
function widthOnlyDimensions(
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  maxHeight: number,
): { w: number; h: number } {
  const proportionalHeight = Math.max(1, Math.round((sourceHeight / sourceWidth) * targetWidth));
  if (proportionalHeight <= maxHeight) return { w: targetWidth, h: proportionalHeight };
  return {
    w: Math.max(1, Math.round((sourceWidth / sourceHeight) * maxHeight)),
    h: maxHeight,
  };
}
