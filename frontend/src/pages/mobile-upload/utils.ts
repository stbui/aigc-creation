import imageCompression from 'browser-image-compression';
/**
 * 手机上传页面的纯函数与外部工具入口 —— 目录内文件的唯一本页工具来源。
 */

import { MAX_EDGE, QUALITY } from './constants';

/**
 * 压缩图片 —— 按最长边限制输出 JPEG。
 *
 * ⚠️ **压缩失败必须回退传原图**: 有些手机相册存的是 HEIC, 浏览器解不出,
 * 若此处直接抛错, 用户就彻底传不上图了 —— 而原图后端是能收的。
 */
export async function compressImage(
  file: File,
): Promise<{ file: File; compressed: boolean; edge?: number }> {
  const original = { file, compressed: false };
  if (!/^image\/(jpeg|png|webp|gif|bmp|avif)$/i.test(file.type) || /\.hei[cf]$/i.test(file.name))
    return original;
  try {
    const blob = await imageCompression(file, {
      maxWidthOrHeight: MAX_EDGE,
      initialQuality: QUALITY,
      fileType: 'image/jpeg',
      // 在本地执行，避免 worker 运行时从 CDN 加载脚本。
      useWebWorker: false,
    });
    if (!blob.size || blob.size >= file.size || blob.type !== 'image/jpeg') return original;
    const url = URL.createObjectURL(blob);
    try {
      const image = await imageCompression.loadImage(url);
      return {
        file: new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: blob.type }),
        compressed: true,
        edge: Math.max(image.naturalWidth, image.naturalHeight),
      };
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return original;
  }
}
