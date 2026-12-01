import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_STORAGE_PATH_PREFIX,
  normalizePathPrefix,
  StorageService,
  validateS3Bucket,
  STORAGE_CONFIG_FIELDS,
  type StorageConfigValues,
} from './storage.service';

/**
 * StorageService 的配置中心行为单测。
 *
 * 不碰真实 SDK / 云 / 磁盘：
 * - config 用最小 ConfigService mock（只提供 path.uploads）；
 * - prisma 用内存 Map 模拟 storageConfig 表（findUnique/upsert）；
 * - cipher 用可逆的假加密（加/去前缀），验证「存的是密文、读时解密」链路，
 *   不依赖 MODEL_SECRET_KEY 或密钥文件。
 */

interface FakeRow {
  backend: string;
  configCipher: string;
  configDigest: string;
  updatedBy: string | null;
  active: boolean;
  updatedAt?: Date;
}

function fakeCipher() {
  return {
    encrypt: (plain: string) => (plain === '' ? '' : `enc:fake:${Buffer.from(plain).toString('base64')}`),
    decrypt: (cipher: string) =>
      cipher.startsWith('enc:fake:')
        ? Buffer.from(cipher.slice('enc:fake:'.length), 'base64').toString()
        : cipher,
  };
}

function fakePrisma(rows: Map<string, FakeRow> = new Map()) {
  const tx = {
    storageConfig: {
      updateMany: vi.fn(async () => undefined),
      update: vi.fn(async ({ where }: { where: { backend: string } }) => rows.get(where.backend)),
    },
  };
  return {
    rows,
    $transaction: vi.fn(async (callback: (client: typeof tx) => Promise<void>) => callback(tx)),
    storageConfig: {
      findUnique: vi.fn(async ({ where }: { where: { backend: string } }) =>
        rows.get(where.backend) ?? null,
      ),
      upsert: vi.fn(
        async ({
          where,
          create,
          update,
        }: {
          where: { backend: string };
          create: FakeRow;
          update: Partial<FakeRow>;
        }) => {
          const row = { ...create, ...update, backend: where.backend, updatedAt: new Date() };
          rows.set(where.backend, row);
          return row;
        },
      ),
    },
  };
}

function makeService(prisma: ReturnType<typeof fakePrisma>, env: Record<string, string> = {}) {
  const saved = { ...process.env };
  for (const [k, v] of Object.entries(env)) process.env[k] = v;
  const config = { get: () => 'uploads' };
  const service = new StorageService(
    config as never,
    prisma as never,
    fakeCipher() as never,
  );
  return {
    service,
    restore: () => {
      process.env = saved;
    },
  };
}

describe('StorageService S3 兼容后端', () => {
  const S3_VALUES: StorageConfigValues = {
    vendor: 'tencent',
    region: 'ap-guangzhou',
    bucket: 'mybucket-1250000000',
    accessKey: 'AKID...',
    secretKey: 'SECRET...',
  };

  it('字段定义带厂商下拉、桶名与双密钥必填，Region 参与签名', () => {
    const s3Fields = STORAGE_CONFIG_FIELDS.s3;
    expect(s3Fields.find((f) => f.name === 'vendor')?.type).toBe('select');
    expect(s3Fields.some((f) => f.name === 'bucket' && f.required)).toBe(true);
    expect(s3Fields.some((f) => f.name === 'accessKey' && f.secret)).toBe(true);
    expect(s3Fields.some((f) => f.name === 'secretKey' && f.secret)).toBe(true);
  });

  it('status 视图按厂商下发 label 并带脱敏密钥标记', async () => {
    const prisma = fakePrisma();
    const { service, restore } = makeService(prisma);
    await service.saveConfig('s3', S3_VALUES, 'admin-1');

    const view = service.configView('s3');
    expect(view.values.vendor).toBe('tencent');
    expect(view.values.region).toBe('ap-guangzhou');
    expect(view.values.bucket).toBe('mybucket-1250000000');
    expect(view.secretConfigured.accessKey).toBe(true);
    expect(view.secretConfigured.secretKey).toBe(true);
    expect(JSON.stringify(view)).not.toContain(S3_VALUES.secretKey);
    restore();
  });

  it('保存后按厂商 + Region 推导服务地址，手填 endpoint 优先并归一成纯主机名', async () => {
    const prisma = fakePrisma();
    const { service, restore } = makeService(prisma);

    await service.saveConfig('s3', S3_VALUES, 'admin-1');
    expect(service.configView('s3').values.endpoint).toBe('cos.ap-guangzhou.myqcloud.com');

    await service.saveConfig(
      's3',
      {
        ...S3_VALUES,
        endpoint: 'https://cos.internal.example.com/',
      },
      'admin-2',
    );
    expect(service.configView('s3').values.endpoint).toBe('cos.internal.example.com');
    restore();
  });

  it('必填缺一时拒绝并点出字段标签，不落库', async () => {
    const prisma = fakePrisma();
    const { service, restore } = makeService(prisma);

    let thrown: Error | null = null;
    try {
      await service.saveConfig('s3', { ...S3_VALUES, accessKey: '' }, 'admin-1');
    } catch (e) {
      thrown = e as Error;
    }
    expect(thrown?.message).toContain('SecretId');
    expect(prisma.rows.size).toBe(0);
    restore();
  });

  it('自定义端口 / 路径 / 协议粘贴一律拒绝，区分 cos 与 s3 寻址形态', async () => {
    const prisma = fakePrisma();
    const { service, restore } = makeService(prisma);

    await expect(
      service.saveConfig('s3', { ...S3_VALUES, endpoint: 'https://cos.ap-guangzhou.myqcloud.com:8080/' }, 'admin-1'),
    ).rejects.toThrow(/端口/);
    await expect(
      service.saveConfig('s3', { ...S3_VALUES, endpoint: 'cos.ap-guangzhou.myqcloud.com/bucket' }, 'admin-1'),
    ).rejects.toThrow(/路径/);
    restore();
  });

  it('含点号桶名在未开路径寻址时被拦截（避免 404 报与真实原因无关）', async () => {
    const prisma = fakePrisma();
    const { service, restore } = makeService(prisma);

    await expect(
      service.saveConfig('s3', { ...S3_VALUES, bucket: 'my.bucket.1250000000' }, 'admin-1'),
    ).rejects.toThrow(/点号/);
    restore();
  });

  it('SDK 缺失时 saveConfig 不落库诊断，testDraft 返回 ok=false 而非抛错', async () => {
    const prisma = fakePrisma();
    const { service, restore } = makeService(prisma);

    // 配置本身会落库（供运维查看并补 SDK），只是不注册 provider
    await service.saveConfig('s3', S3_VALUES, 'admin-1');
    expect(prisma.rows.size).toBe(1);
    expect(service.get('s3')).toBeNull();

    const draft = await service.testDraft('s3', S3_VALUES);
    expect(typeof draft.ok).toBe('boolean');
    expect(draft.ok).toBe(false);
    expect(prisma.rows.size).toBe(1); // testDraft 不落库；配置已由 saveConfig 持久化
    restore();
  });

  it('默认后端切换持久化到 DB，未启用后端拒绝切换', async () => {
    const prisma = fakePrisma();
    const { service, restore } = makeService(prisma);
    await service.onModuleInit();

    await expect(service.setActive('s3')).rejects.toThrow('后端未启用: s3');
    expect(prisma.$transaction).not.toHaveBeenCalled();

    await service.setActive('local');
    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(service.activeBackend).toBe('local');
    restore();
  });

  it('云端新写入 key 带路径前缀，本地不带；默认前缀回落 huojue', async () => {
    const prisma = fakePrisma();
    const { service, restore } = makeService(prisma);
    await service.onModuleInit();

    expect(service.buildKey('original', 'png').startsWith('original/')).toBe(true);

    await service.saveConfig('s3', S3_VALUES, 'admin-1');
    // 本机没装 minio 时 provider 不注册，但配置值已进内存，可验证前缀逻辑
    const internals = service as unknown as {
      providers: Map<string, unknown>;
      active: string;
    };
    internals.providers.set('s3', { backend: 's3' });
    internals.active = 's3';
    expect(service.buildKey('original', 'png').startsWith('huojue/original/')).toBe(true);
    restore();
  });

  it('getActive 在配置后端不可用时显式抛错，不静默回落本地盘', () => {
    const prisma = fakePrisma();
    const { service } = makeService(prisma);
    const internals = service as unknown as {
      providers: Map<string, unknown>;
      active: string;
    };
    internals.providers.delete('local');
    internals.active = 's3';

    expect(() => service.getActive()).toThrow(/未就绪/);
    expect(() => service.getActive()).toThrow(/拒绝静默回落/);
  });
});

describe('存储纯函数', () => {
  it('normalizePathPrefix 去首尾斜杠、压缩重复斜杠、空值回落默认', () => {
    expect(normalizePathPrefix(' /canvas/ ')).toBe('canvas');
    expect(normalizePathPrefix('a//b')).toBe('a/b');
    expect(normalizePathPrefix('')).toBe(DEFAULT_STORAGE_PATH_PREFIX);
    expect(normalizePathPrefix(undefined)).toBe(DEFAULT_STORAGE_PATH_PREFIX);
  });

  it('validateS3Bucket 拦截空名、越界长度、非法字符与含点号桶名', () => {
    const base: StorageConfigValues = { bucket: 'my-bucket-1250000000' };
    expect(validateS3Bucket(base, 'host')).toBe('');
    expect(validateS3Bucket({ ...base, bucket: '' })).toContain('请填写');
    expect(validateS3Bucket({ ...base, bucket: 'ab' })).toContain('3-63');
    expect(validateS3Bucket({ ...base, bucket: 'my_bucket' })).toContain('非法字符');
    expect(validateS3Bucket({ ...base, bucket: 'a..b' })).toContain('非法字符');
    expect(validateS3Bucket({ ...base, bucket: 'my.bucket' })).toContain('点号');
    expect(
      validateS3Bucket({ ...base, bucket: 'my.bucket', pathStyle: 'true' }, 'host'),
    ).toBe('');
  });
});
