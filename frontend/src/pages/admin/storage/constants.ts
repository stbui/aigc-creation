/**
 * 存储配置的选项表与后端元信息。
 *
 * 本目录派生的类型统一从 `./types` 取；此处只放常量与选项表，不放函数 / 请求 / 组件。
 */

import { Cloud, HardDrive } from 'lucide-react';
import type { StorageBackendId } from './types';

/** 固定展示顺序：与 STORAGE_BACKENDS 一致，避免接口返回顺序决定版面 */
export const BACKEND_ORDER: StorageBackendId[] = ['local', 's3'];

/** Asset.kind → 中文。未知值原样显示，不静默丢弃 */
export const KIND_LABEL: Record<string, string> = {
  original: '原始素材',
  generated: '生成图片',
};

export const KIND_ORDER = ['original', 'generated'];

/**
 * SDK 命令属于部署期依赖；连接参数和凭据统一由后端字段定义驱动，保存在数据库。
 */
export const META: Record<
  StorageBackendId,
  {
    label: string;
    desc: string;
    icon: typeof HardDrive;
    /** 部署期安装命令（三家 SDK 已锁定在 backend/package.json） */
    sdk?: string;
  }
> = {
  local: {
    label: '本地磁盘',
    desc: '文件存于 backend/uploads/，可配置对外访问地址',
    icon: HardDrive,
  },
  s3: {
    label: '云对象存储',
    desc: '按厂商接入各自的官方 SDK：阿里云 OSS（ali-oss）、腾讯云 COS（cos-nodejs-sdk-v5）、七牛云 Kodo（qiniu）',
    icon: Cloud,
    sdk: 'npm --prefix backend ci',
  },
};
