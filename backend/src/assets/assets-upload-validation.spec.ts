import 'reflect-metadata';
import { ExecutionContext, Global, INestApplication, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { mkdtemp, rm } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RateLimitGuard } from '../common/rate-limit.guard';
import { SettingsService } from '../common/settings.service';
import { SignedUrlService } from '../common/signed-url.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { AssetUrlService } from '../storage/asset-url.service';
import { AssetsModule } from './assets.module';

/** 1x1 合法 PNG */
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

const prismaStub = {
  project: { findFirst: vi.fn().mockResolvedValue({ ownerId: 'owner-1' }) },
  $transaction: vi.fn().mockImplementation((callback: (tx: unknown) => unknown) =>
    callback({
      project: { findFirst: vi.fn().mockResolvedValue({ id: 'project-1' }) },
      asset: {
        create: vi.fn().mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
          id: 'asset-1',
          sourceUrl: '/uploads/original/test.png',
          ...data,
        })),
      },
    }),
  ),
};

const storageStub = {
  getActive: vi.fn().mockReturnValue({
    backend: 'local',
    put: vi.fn().mockImplementation(async (key: string, data: Buffer) => ({
      key,
      sizeBytes: data.length,
    })),
    url: vi.fn().mockResolvedValue('/uploads/original/test.png'),
    delete: vi.fn().mockResolvedValue(undefined),
  }),
  buildKey: vi.fn((category: string, ext: string) => `${category}/202612/test.${ext}`),
  readUrl: vi.fn().mockResolvedValue(null),
  thumbUrl: vi.fn().mockResolvedValue(null),
};

const settingsStub = {
  uploadLimits: vi.fn().mockResolvedValue({ maxSizeMb: 10, maxBytes: 10 * 1024 * 1024 }),
};

/**
 * 上传链路要用到的依赖在 `AppModule` 里是全局模块（Prisma / Storage / Common），
 * `AssetsModule` 自身不 imports 它们。这里用全局测试模块补齐，既不复制
 * `AssetsModule` 的 multer 装配，也不连真实数据库。
 *
 * 用 `Global()(Module()(...))` 的函数式写法而不是装饰器语法：本项目 vitest 5
 * 的 esbuild 管线不开 legacy decorator，spec 里的 `@Module` 会直接语法报错。
 */
class UploadTestDepsModule {}
Module({
  providers: [
    { provide: PrismaService, useValue: prismaStub },
    { provide: StorageService, useValue: storageStub },
    { provide: SettingsService, useValue: settingsStub },
    { provide: SignedUrlService, useValue: { sign: vi.fn().mockReturnValue(null) } },
    AssetUrlService,
  ],
  exports: [PrismaService, StorageService, SettingsService, SignedUrlService, AssetUrlService],
})(UploadTestDepsModule);
Global()(UploadTestDepsModule);

/**
 * `POST /assets/upload` 的字节校验（真实 multer + controller + AssetsService）。
 *
 * 与 `assets-upload.spec.ts` 的区别：那边替换掉 AssetsService 只验装配，这里
 * **不替换 service**，只把数据库与存储换成替身，走完整条上传链路。
 *
 * 守的是客户端可伪造的那一层：`file.mimetype` 与文件名都由请求方声明，只有
 * 文件头不可伪造。multer 的 100MB 硬上限放行后，service 必须按运营配置的字节
 * 上限与真实格式再拦一次 —— 否则这些文件会直接进入建任务链路。
 */
describe('POST /assets/upload 的字节校验', () => {
  let app: INestApplication;
  let uploadsDir: string;
  let previousUploadDir: string | undefined;

  beforeAll(async () => {
    uploadsDir = await mkdtemp(join(tmpdir(), 'assets-upload-validation-'));
    previousUploadDir = process.env.UPLOAD_DIR;
    process.env.UPLOAD_DIR = uploadsDir;

    const moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), UploadTestDepsModule, AssetsModule],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          const req = context.switchToHttp().getRequest<Record<string, unknown>>();
          req.user = { id: 'owner-1', email: 'owner@example.com' };
          return true;
        },
      })
      .overrideGuard(RateLimitGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
    if (previousUploadDir === undefined) delete process.env.UPLOAD_DIR;
    else process.env.UPLOAD_DIR = previousUploadDir;
    await rm(uploadsDir, { recursive: true, force: true });
  });

  async function upload(content: Buffer, filename: string, contentType: string) {
    return request(app.getHttpServer())
      .post('/assets/upload')
      .field('projectId', 'project-1')
      .attach('file', content, { filename, contentType })
      .timeout(5000);
  }

  it('合法 PNG 上传成功并返回真实尺寸', async () => {
    const res = await upload(PNG_1X1, 'photo.png', 'image/png');

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ width: 1, height: 1, format: 'image/png' });
  });

  it('11MB PNG 被 40001 拒绝', async () => {
    const huge = Buffer.alloc(11 * 1024 * 1024);
    PNG_1X1.copy(huge, 0);

    const res = await upload(huge, 'huge.png', 'image/png');

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: 40001, message: '图片不能超过 10 MB' });
  }, 30_000);

  it.each([
    ['image/gif', 'anim.gif', Buffer.concat([Buffer.from('GIF89a'), Buffer.alloc(64)])],
    ['text/plain', 'notes.txt', Buffer.from('这不是图片')],
    ['image/png', 'fake.png', Buffer.from('not a png at all')],
  ])('声明 %s 的非法内容被 40001 拒绝', async (contentType, filename, content) => {
    const res = await upload(content, filename, contentType);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: 40001 });
  });
});
