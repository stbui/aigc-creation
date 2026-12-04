import { describe, expect, it } from 'vitest';

import { inspectUploadedImage } from './image-validation';

/** 只构造文件头，不生成完整像素数据；校验器读取的正是这段元信息。 */
function pngBuffer(width: number, height: number, size = 64): Buffer {
  const buffer = Buffer.alloc(Math.max(size, 24));
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buffer, 0);
  buffer.write('IHDR', 12, 'ascii');
  buffer.writeUInt32BE(width, 16);
  buffer.writeUInt32BE(height, 20);
  return buffer;
}

describe('inspectUploadedImage 运行时限制', () => {
  it('按调用方传入的字节上限拒绝文件', () => {
    const buffer = pngBuffer(10, 10, 1024 * 1024 + 1);

    expect(() =>
      inspectUploadedImage(buffer, {
        maxBytes: 1024 * 1024,
      }),
    ).toThrow('图片不能超过 1 MB');
  });

  it('不因像素数量或格式配置额外拒绝图片', () => {
    expect(inspectUploadedImage(pngBuffer(20_000, 20_000))).toMatchObject({
      mime: 'image/png',
      width: 20_000,
      height: 20_000,
    });
  });

  it('超大非图片按格式拒绝，不套用图片字节上限', () => {
    const buffer = Buffer.alloc(2 * 1024 * 1024 + 1, 0x41);

    expect(() => inspectUploadedImage(buffer, { maxBytes: 1024 * 1024 })).toThrow(
      '文件内容不是有效的 PNG、JPG 或 WebP 图片',
    );
  });
});
