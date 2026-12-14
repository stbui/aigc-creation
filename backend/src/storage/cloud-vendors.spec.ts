import { describe, expect, it } from 'vitest';
import { CLOUD_VENDORS, CLOUD_VENDOR_OPTIONS, findCloudVendor } from './cloud-vendors';
import { isSdkInstalled } from './storage.utils';

/**
 * 厂商目录是后台下拉、校验规则与 provider 分派的共同来源。
 *
 * 这里钉住三件事：只有三家官方 SDK 厂商、必填规则与各 provider 的实际要求一致、
 * 未知值一律查不到（不能静默落到某个默认厂商）。
 */
describe('CLOUD_VENDORS', () => {
  it('只保留三家官方 SDK，顺序即后台下拉顺序', () => {
    expect(CLOUD_VENDORS.map((vendor) => vendor.value)).toEqual(['aliyun', 'tencent', 'qiniu']);
    expect(CLOUD_VENDORS.map((vendor) => vendor.label)).toEqual([
      '阿里云 OSS',
      '腾讯云 COS',
      '七牛云 Kodo',
    ]);
    expect(CLOUD_VENDORS.map((vendor) => vendor.sdk)).toEqual([
      'ali-oss',
      'cos-nodejs-sdk-v5',
      'qiniu',
    ]);
  });

  it('Region 与对外域名的必填规则和 provider 实现一致', () => {
    const byValue = new Map(CLOUD_VENDORS.map((vendor) => [vendor.value, vendor]));
    expect(byValue.get('aliyun')).toMatchObject({
      regionRequired: true,
      regionPlaceholder: 'oss-cn-guangzhou',
      domainRequired: false,
    });
    expect(byValue.get('tencent')).toMatchObject({
      regionRequired: true,
      regionPlaceholder: 'ap-guangzhou',
      domainRequired: false,
    });
    expect(byValue.get('qiniu')).toMatchObject({
      regionRequired: false,
      regionPlaceholder: '',
      domainRequired: true,
    });
  });

  it('每个厂商都带一句读取出口说明', () => {
    for (const vendor of CLOUD_VENDORS) {
      expect(vendor.hint.length).toBeGreaterThan(0);
    }
  });

  it('登记的 SDK 包名都能解析，目录与依赖没有漂移', () => {
    for (const vendor of CLOUD_VENDORS) {
      expect(isSdkInstalled(vendor.sdk), `${vendor.value} 的 SDK ${vendor.sdk} 未安装`).toBe(true);
    }
  });
});

describe('findCloudVendor', () => {
  it('按 id 命中，并去掉首尾空白', () => {
    expect(findCloudVendor('tencent')?.label).toBe('腾讯云 COS');
    expect(findCloudVendor('  qiniu ')?.sdk).toBe('qiniu');
  });

  it('未知值、空串与未填写都返回 undefined', () => {
    expect(findCloudVendor('aws')).toBeUndefined();
    expect(findCloudVendor('')).toBeUndefined();
    expect(findCloudVendor(undefined)).toBeUndefined();
  });
});

describe('CLOUD_VENDOR_OPTIONS', () => {
  it('与目录同序，只暴露 value / label', () => {
    expect(CLOUD_VENDOR_OPTIONS).toEqual(
      CLOUD_VENDORS.map(({ value, label }) => ({ value, label })),
    );
    expect(Object.keys(CLOUD_VENDOR_OPTIONS[0])).toEqual(['value', 'label']);
  });
});
