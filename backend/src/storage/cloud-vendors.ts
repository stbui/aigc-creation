/**
 * 云端对象存储厂商目录。
 *
 * 每个厂商用各自官方 SDK，服务地址、签名算法与图片处理参数都由该 SDK 决定，
 * 不再共享一套 S3 兼容客户端 —— 自定义域名签名、私有桶直读这类能力各家实现
 * 差异太大，硬套统一协议会退化成「看起来支持，实际签名不对」。
 */

export type CloudVendorId = 'aliyun' | 'tencent' | 'qiniu';

export interface CloudVendor {
  value: CloudVendorId;
  label: string;
  /** 官方 Node SDK 包名，启动诊断与后台提示共用 */
  sdk: string;
  /** Region 输入提示；空串表示该厂商不需要 Region */
  regionPlaceholder: string;
  /** 是否必须填写 Region（参与签名或定位服务地址） */
  regionRequired: boolean;
  /** 是否必须填写对外访问域名（下载链接只能基于空间绑定域名） */
  domainRequired: boolean;
  /** 一句话说明该厂商的读取出口形态，展示在字段提示里 */
  hint: string;
}

/** 顺序即后台下拉顺序。 */
export const CLOUD_VENDORS: CloudVendor[] = [
  {
    value: 'aliyun',
    label: '阿里云 OSS',
    sdk: 'ali-oss',
    regionPlaceholder: 'oss-cn-guangzhou',
    regionRequired: true,
    domainRequired: false,
    hint: '私有桶可只填 Region，链接签在 OSS 域名上；填了绑定到桶的自定义域名后，签名直接落在该域名。',
  },
  {
    value: 'tencent',
    label: '腾讯云 COS',
    sdk: 'cos-nodejs-sdk-v5',
    regionPlaceholder: 'ap-guangzhou',
    regionRequired: true,
    domainRequired: false,
    hint: '桶名必须是「名称-APPID」形态，例如 mybucket-1250000000。私有桶链接签在 COS 域名上。',
  },
  {
    value: 'qiniu',
    label: '七牛云 Kodo',
    sdk: 'qiniu',
    regionPlaceholder: '',
    regionRequired: false,
    domainRequired: true,
    hint: '下载链接只能基于空间绑定的域名，因此「对外访问域名」必填；私有空间由 SDK 生成带 token 的链接。',
  },
];

const VENDOR_BY_VALUE = new Map(CLOUD_VENDORS.map((vendor) => [vendor.value, vendor]));

export function findCloudVendor(value: string | undefined): CloudVendor | undefined {
  return VENDOR_BY_VALUE.get(String(value ?? '').trim() as CloudVendorId);
}

/** 下拉选项（供后台表单渲染，顺序与 CLOUD_VENDORS 一致）。 */
export const CLOUD_VENDOR_OPTIONS = CLOUD_VENDORS.map(({ value, label }) => ({ value, label }));
