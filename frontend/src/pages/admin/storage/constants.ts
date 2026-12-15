/**
 * 存储配置的选项表与说明文案。
 *
 * 本目录派生的类型统一从 `./types` 取；此处只放常量与选项表，不放函数 / 请求 / 组件。
 * 文案原则：先写「影响什么」，再写「怎么填」，不堆形容词。
 */

import { Cloud, HardDrive } from 'lucide-react';
import type { CloudVendorId, StorageBackendId } from './types';

/** 固定展示顺序：与后端 STORAGE_BACKENDS 一致，避免接口返回顺序决定版面。 */
export const BACKEND_ORDER: StorageBackendId[] = ['local', 's3'];

/** Asset.kind → 中文。未知值原样显示，不静默丢弃。 */
export const KIND_LABEL: Record<string, string> = {
  original: '原始素材',
  generated: '生成图片',
};

export const KIND_ORDER = ['original', 'generated'];

/** Asset.status → 中文。 */
export const STATUS_LABEL: Record<string, string> = {
  visible: '已上架',
  hidden: '已下架',
};

export const STATUS_ORDER = ['visible', 'hidden'];

/** 后端身份与默认说明；SDK 命令属于部署期依赖。 */
export const META: Record<
  StorageBackendId,
  {
    label: string;
    icon: typeof HardDrive;
    /** 部署期安装命令（三家 SDK 已锁定在 backend/package.json） */
    sdk?: string;
  }
> = {
  local: {
    label: '本地磁盘',
    icon: HardDrive,
  },
  s3: {
    label: '云对象存储',
    icon: Cloud,
    sdk: 'npm --prefix backend ci',
  },
};

/** 云端厂商的差异化事实；用于选择卡、对照表与字段提示。 */
export const VENDOR_META: Record<
  CloudVendorId,
  {
    label: string;
    sdk: string;
    regionRequired: boolean;
    domainRequired: boolean;
    regionText: string;
    domainText: string;
    signatureText: string;
    hint: string;
  }
> = {
  aliyun: {
    label: '阿里云 OSS',
    sdk: 'ali-oss',
    regionRequired: true,
    domainRequired: false,
    regionText: '必填，如 oss-cn-guangzhou',
    domainText: '可选；填写后签名落在自定义域名',
    signatureText: 'OSS 域名 / 绑定域名',
    hint: 'Region 参与签名与服务地址推导；私有桶可只填 Region，链接签在 OSS 域名上。',
  },
  tencent: {
    label: '腾讯云 COS',
    sdk: 'cos-nodejs-sdk-v5',
    regionRequired: true,
    domainRequired: false,
    regionText: '必填，如 ap-guangzhou',
    domainText: '私有桶须留空，仅公共读可填',
    signatureText: '固定落在 COS 域名',
    hint: '桶名必须是「名称-APPID」形态；私有桶签名不会落在 CDN 域名上。',
  },
  qiniu: {
    label: '七牛云 Kodo',
    sdk: 'qiniu',
    regionRequired: false,
    domainRequired: true,
    regionText: '不需要',
    domainText: '必填，空间绑定的访问域名',
    signatureText: '空间绑定域名',
    hint: '下载链接只能基于空间绑定的域名；私有空间由 SDK 生成带 token 的链接。',
  },
};

export const VENDOR_ORDER: CloudVendorId[] = ['aliyun', 'tencent', 'qiniu'];

/** 抽屉内各分组的用途说明。 */
export const GROUP_NOTE: Record<string, string> = {
  '连接位置': '决定对象写到哪个厂商、哪个桶。',
  '读取出口': '决定浏览器拿到的链接形态与有效期。',
  '服务端凭据': '只在服务端使用，密文入库，页面仅回显脱敏值。',
  '高级': '少见参数；拿不准时保持默认。',
};

/**
 * 两列并排的字段对。未列出的字段独占一行。
 * 只影响抽屉排版，不改变后端下发的字段顺序与分组。
 */
export const FIELD_PAIRS: Record<string, string> = {
  region: 'bucket',
  accessMode: 'urlExpiresSeconds',
  accessKey: 'secretKey',
};
