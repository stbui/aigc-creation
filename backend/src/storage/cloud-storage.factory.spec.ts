import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CloudProviderConfig } from './cloud-storage.config';

/**
 * 工厂只做厂商分派，因此三个 provider 整体替换成记录构造参数的假类：
 * 单测不加载任何云 SDK，也不产生网络或凭据依赖。
 */
const constructed = vi.hoisted(() => [] as Array<{ vendor: string; cfg: unknown }>);

function fakeProvider(vendor: string) {
  return class {
    readonly backend = 's3';
    constructor(readonly cfg: unknown) {
      constructed.push({ vendor, cfg });
    }
  };
}

vi.mock('./aliyun-oss.provider', () => ({ AliyunOssProvider: fakeProvider('aliyun') }));
vi.mock('./tencent-cos.provider', () => ({ TencentCosProvider: fakeProvider('tencent') }));
vi.mock('./qiniu-kodo.provider', () => ({ QiniuKodoProvider: fakeProvider('qiniu') }));

import { AliyunOssProvider } from './aliyun-oss.provider';
import { createCloudProvider } from './cloud-storage.factory';
import { QiniuKodoProvider } from './qiniu-kodo.provider';
import { TencentCosProvider } from './tencent-cos.provider';

const CFG: CloudProviderConfig = {
  vendor: 'aliyun',
  region: 'oss-cn-guangzhou',
  bucket: '431103-assets',
  accessKey: 'ak',
  secretKey: 'sk',
  accessMode: 'signed',
};

describe('createCloudProvider', () => {
  beforeEach(() => {
    constructed.length = 0;
  });

  it('阿里云分派给 ali-oss provider，配置原样透传', () => {
    const provider = createCloudProvider(CFG);
    expect(provider).toBeInstanceOf(AliyunOssProvider);
    expect(provider.backend).toBe('s3');
    expect(constructed).toEqual([{ vendor: 'aliyun', cfg: CFG }]);
  });

  it('腾讯云分派给 cos provider', () => {
    const provider = createCloudProvider({ ...CFG, vendor: 'tencent', region: 'ap-guangzhou' });
    expect(provider).toBeInstanceOf(TencentCosProvider);
    expect(constructed.map((item) => item.vendor)).toEqual(['tencent']);
  });

  it('七牛分派给 Kodo provider', () => {
    const provider = createCloudProvider({
      ...CFG,
      vendor: 'qiniu',
      region: undefined,
      publicBaseUrl: 'https://assets.example.com',
    });
    expect(provider).toBeInstanceOf(QiniuKodoProvider);
    expect(constructed.map((item) => item.vendor)).toEqual(['qiniu']);
  });

  it('厂商 id 带空白时按裁剪后的值分派', () => {
    expect(createCloudProvider({ ...CFG, vendor: ' aliyun ' })).toBeInstanceOf(AliyunOssProvider);
  });

  it('未知厂商在构造任何 provider 之前就抛错', () => {
    expect(() => createCloudProvider({ ...CFG, vendor: 'aws' })).toThrow('未知的对象存储厂商: aws');
    expect(constructed).toHaveLength(0);
  });

  it('未填厂商时错误文案标出空值', () => {
    expect(() => createCloudProvider({ ...CFG, vendor: '' })).toThrow(
      '未知的对象存储厂商: (未填写)',
    );
  });
});
