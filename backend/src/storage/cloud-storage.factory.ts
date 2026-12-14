import { AliyunOssProvider } from './aliyun-oss.provider';
import type { CloudProviderConfig } from './cloud-storage.config';
import { findCloudVendor } from './cloud-vendors';
import { QiniuKodoProvider } from './qiniu-kodo.provider';
import type { StorageProvider } from './storage.contract';
import { TencentCosProvider } from './tencent-cos.provider';

export type { CloudProviderConfig } from './cloud-storage.config';

/**
 * 按厂商构造云端 provider。
 *
 * 每个厂商走自己的官方 SDK：签名算法、图片处理语法与域名绑定规则都由 SDK
 * 负责，这里只做厂商分派，不再维护一套 S3 兼容实现。
 */
export function createCloudProvider(cfg: CloudProviderConfig): StorageProvider {
  const vendor = findCloudVendor(cfg.vendor);
  if (!vendor) throw new Error(`未知的对象存储厂商: ${cfg.vendor || '(未填写)'}`);
  switch (vendor.value) {
    case 'aliyun':
      return new AliyunOssProvider(cfg);
    case 'tencent':
      return new TencentCosProvider(cfg);
    case 'qiniu':
      return new QiniuKodoProvider(cfg);
  }
}
