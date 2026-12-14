import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppError } from '../common/app.exception';
import { AssetsService } from './assets.service';

/** 1x1 合法 PNG（真实可解码的像素数据） */
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

/** 只写文件头、不带像素数据的 PNG；校验器读取的正是这段元信息。 */
function pngHeaderBuffer(width: number, height: number, size = 64): Buffer {
  const buffer = Buffer.alloc(Math.max(size, 24));
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buffer, 0);
  buffer.write('IHDR', 12, 'ascii');
  buffer.writeUInt32BE(width, 16);
  buffer.writeUInt32BE(height, 20);
  return buffer;
}

/**
 * 只写文件头的 JPEG（SOI + APP0 + SOF0）。
 *
 * `createOriginal` 只按文件头判定格式与尺寸（Jimp 完整解码在别的入口），所以
 * 这段字节足以走通真实校验路径；尺寸落在 SOF0 段里，与真实相机文件同构。
 */
function jpegHeaderBuffer(width: number, height: number, size = 128): Buffer {
  const buffer = Buffer.alloc(Math.max(size, 40));
  buffer[0] = 0xff;
  buffer[1] = 0xd8; // SOI
  buffer[2] = 0xff;
  buffer[3] = 0xe0; // APP0
  buffer.writeUInt16BE(0x0010, 4); // 段长 16（含自身两字节）
  buffer.write('JFIF\0', 6, 'ascii');
  const sof = 20;
  buffer[sof] = 0xff;
  buffer[sof + 1] = 0xc0; // SOF0
  buffer.writeUInt16BE(0x0011, sof + 2); // 段长 17
  buffer[sof + 4] = 8; // 精度
  buffer.writeUInt16BE(height, sof + 5);
  buffer.writeUInt16BE(width, sof + 7);
  buffer[sof + 9] = 3; // 分量数
  return buffer;
}

/** 只写文件头的 WebP（RIFF + WEBP + VP8X），尺寸为 24–29 字节的 24 位小端值减一。 */
function webpHeaderBuffer(width: number, height: number, size = 64): Buffer {
  const buffer = Buffer.alloc(Math.max(size, 30));
  buffer.write('RIFF', 0, 'ascii');
  buffer.writeUInt32LE(buffer.length - 8, 4);
  buffer.write('WEBP', 8, 'ascii');
  buffer.write('VP8X', 12, 'ascii');
  buffer.writeUInt32LE(10, 16);
  buffer.writeUIntLE(width - 1, 24, 3);
  buffer.writeUIntLE(height - 1, 27, 3);
  return buffer;
}

/**
 * `AssetsService.createOriginal` 的校验与落库投影。
 *
 * 守两层：**原图字节必须原样交给存储**（`cec3844e` 的意图是不改写字节，不是
 * 放弃校验），以及**字节校验必须发生在写存储之前**。后者一旦缺失，客户端声明的
 * mimetype / 扩展名就成了唯一闸口：11MB PNG、GIF、纯文本、十几字节的伪 PNG
 * 都能落库并进入建任务链路。
 */
describe('AssetsService 原图上传', () => {
  let root = '';
  let previousUploadDir: string | undefined;
  let provider: {
    backend: 'local';
    put: ReturnType<typeof vi.fn>;
    url: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  let tx: {
    project: { findFirst: ReturnType<typeof vi.fn> };
    asset: { create: ReturnType<typeof vi.fn> };
  };
  let prisma: {
    project: { findFirst: ReturnType<typeof vi.fn> };
    $transaction: ReturnType<typeof vi.fn>;
  };
  let storage: { getActive: ReturnType<typeof vi.fn>; buildKey: ReturnType<typeof vi.fn> };
  let settings: { uploadLimits: ReturnType<typeof vi.fn> };
  let service: AssetsService;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'asset-original-bytes-'));
    await mkdir(join(root, 'original'), { recursive: true });
    previousUploadDir = process.env.UPLOAD_DIR;
    process.env.UPLOAD_DIR = root;

    provider = {
      backend: 'local' as const,
      put: vi.fn().mockImplementation(async (key: string, data: Buffer, contentType: string) => ({
        key,
        sizeBytes: data.length,
        contentType,
      })),
      url: vi.fn().mockResolvedValue('/uploads/original/test.png'),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    const asset = { id: 'asset-1', ownerId: 'owner-1', sourceUrl: '/uploads/original/test.png' };
    tx = {
      project: { findFirst: vi.fn().mockResolvedValue({ id: 'project-1' }) },
      asset: { create: vi.fn().mockResolvedValue(asset) },
    };
    prisma = {
      project: { findFirst: vi.fn().mockResolvedValue({ ownerId: 'owner-1' }) },
      $transaction: vi
        .fn()
        .mockImplementation((callback: (client: typeof tx) => unknown) => callback(tx)),
    };
    storage = {
      getActive: vi.fn().mockReturnValue(provider),
      buildKey: vi.fn((category: string, ext: string) => `${category}/202612/test.${ext}`),
      readUrl: vi.fn().mockResolvedValue(null),
      thumbUrl: vi.fn().mockResolvedValue(null),
    };
    settings = {
      uploadLimits: vi.fn().mockResolvedValue({ maxSizeMb: 10, maxBytes: 10 * 1024 * 1024 }),
    };
    service = new AssetsService(
      prisma as never,
      storage as never,
      {
        resolve: vi.fn(async (a: { sourceUrl: string }) => a.sourceUrl),
        thumb: vi.fn().mockResolvedValue(null),
      } as never,
      { sign: vi.fn().mockReturnValue(null) } as never,
      settings as never,
    );
  });

  afterEach(async () => {
    if (previousUploadDir === undefined) delete process.env.UPLOAD_DIR;
    else process.env.UPLOAD_DIR = previousUploadDir;
    if (root) await rm(root, { recursive: true, force: true });
  });

  /** 把内容写进临时目录并返回 multer 会给出的那四个字段。 */
  async function placeFile(filename: string, content: Buffer, mimetype = 'image/png') {
    await writeFile(join(root, 'original', filename), content);
    return { filename, originalname: filename, size: content.length, mimetype };
  }

  it('把临时文件的 Buffer 原样传给存储，不重新编码', async () => {
    const file = await placeFile('upload-test.png', PNG_1X1);

    await service.createOriginal('owner-1', 'project-1', file);

    expect(provider.put).toHaveBeenCalledOnce();
    const stored = provider.put.mock.calls[0][1] as Buffer;
    expect(stored.equals(PNG_1X1)).toBe(true);
    expect(tx.asset.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ sizeBytes: PNG_1X1.length }),
    });
  });

  it('按文件头落库真实格式与尺寸，不信任客户端 mimetype / 扩展名', async () => {
    // 客户端谎称是 GIF、名字也不带扩展名；真实字节是 PNG。
    const file = await placeFile('upload-without-ext', PNG_1X1, 'image/gif');

    await service.createOriginal('owner-1', 'project-1', file);

    expect(provider.put.mock.calls[0][2]).toBe('image/png');
    expect(storage.buildKey).toHaveBeenCalledWith('original', 'png');
    expect(tx.asset.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        format: 'image/png',
        width: 1,
        height: 1,
        storageKey: 'original/202612/test.png',
      }),
    });
  });

  it.each([
    ['upload-photo.jpg', 'image/jpeg', () => jpegHeaderBuffer(640, 480), 'image/jpeg', 'jpg'],
    ['upload-pic.webp', 'image/webp', () => webpHeaderBuffer(320, 200), 'image/webp', 'webp'],
  ])(
    'JPG / WebP 成功上传，format 与宽高取自文件头真实值（%s）',
    async (filename, mimetype, build, expectedFormat, expectedExt) => {
      // 客户端声明的 mimetype 与真实字节一致；断言的是 service 自己读出的值，
      // 落库的 format / width / height 必须来自文件头而不是这四个字段。
      const file = await placeFile(filename, build(), mimetype);

      await service.createOriginal('owner-1', 'project-1', file);

      expect(provider.put).toHaveBeenCalledOnce();
      expect(provider.put.mock.calls[0][2]).toBe(expectedFormat);
      expect(storage.buildKey).toHaveBeenCalledWith('original', expectedExt);
      const expectedDims =
        expectedFormat === 'image/jpeg' ? { width: 640, height: 480 } : { width: 320, height: 200 };
      expect(tx.asset.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          format: expectedFormat,
          width: expectedDims.width,
          height: expectedDims.height,
        }),
      });
    },
  );

  it('按当前生效的 uploadLimits 判定字节上限，而不是写死的常量', async () => {
    // 运营把上限调到 2MB：2MB 内的图放行，3MB 的图被拒，提示里的 MB 数也得是 2。
    settings.uploadLimits.mockResolvedValue({ maxSizeMb: 2, maxBytes: 2 * 1024 * 1024 });

    const threeMb = await placeFile('over-limit.png', pngHeaderBuffer(10, 10, 3 * 1024 * 1024));
    await expect(service.createOriginal('owner-1', 'project-1', threeMb)).rejects.toMatchObject({
      code: 40001,
      message: '图片不能超过 2 MB',
    });
    expect(provider.put).not.toHaveBeenCalled();
    expect(tx.asset.create).not.toHaveBeenCalled();

    const withinLimit = await placeFile(
      'within-limit.png',
      pngHeaderBuffer(10, 10, 2 * 1024 * 1024 - 1024),
    );
    await service.createOriginal('owner-1', 'project-1', withinLimit);

    expect(provider.put).toHaveBeenCalledOnce();
    expect(tx.asset.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ format: 'image/png', width: 10, height: 10 }),
    });
  });

  it('超过运营配置的字节上限（默认 10MB）时按 40001 拒绝', async () => {
    const elevenMbPng = pngHeaderBuffer(1, 1, 11 * 1024 * 1024);
    const file = await placeFile('huge.png', elevenMbPng);

    await expect(service.createOriginal('owner-1', 'project-1', file)).rejects.toMatchObject({
      code: 40001,
      message: '图片不能超过 10 MB',
    });

    expect(existsSync(join(root, 'original', 'huge.png'))).toBe(false);
    expect(provider.put).not.toHaveBeenCalled();
    expect(provider.delete).not.toHaveBeenCalled();
    expect(tx.asset.create).not.toHaveBeenCalled();
  });

  it.each([
    ['image/gif', '动画.gif', Buffer.concat([Buffer.from('GIF89a'), Buffer.alloc(64, 0x00)])],
    ['text/plain', 'notes.txt', Buffer.from('这只是一段文本，不是图片'.repeat(4))],
    // 12 字节：命中 PNG 魔数，但读不到 IHDR 里的尺寸。
    ['image/png', 'fake.png', pngHeaderBuffer(0, 0, 12)],
    // 8 字节：只有 PNG 签名，连 IHDR 都放不下。
    ['image/png', 'stub.png', pngHeaderBuffer(1, 1, 8).subarray(0, 8)],
  ])('拒绝伪装成图片的 %s 文件 %s', async (mimetype, filename, content) => {
    expect(content.length).toBeLessThan(1024);
    const file = await placeFile(filename, content, mimetype);

    const error = await service.createOriginal('owner-1', 'project-1', file).catch((e) => e);

    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({ code: 40001 });
    expect(provider.put).not.toHaveBeenCalled();
    expect(tx.asset.create).not.toHaveBeenCalled();
    expect(existsSync(join(root, 'original', filename))).toBe(false);
  });

  it('校验失败后删除临时文件', async () => {
    const file = await placeFile('bad.png', Buffer.from('not an image'), 'image/png');

    await expect(service.createOriginal('owner-1', 'project-1', file)).rejects.toMatchObject({
      code: 40001,
    });

    expect(existsSync(join(root, 'original', 'bad.png'))).toBe(false);
  });
});
