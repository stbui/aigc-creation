/** 云端 provider 的构造参数（字段与后台配置项逐项对齐）。 */
export interface CloudProviderConfig {
  /** 厂商 id，见 cloud-vendors.ts */
  vendor: string;
  /** 厂商 Region；七牛不需要（留空） */
  region?: string;
  /** 桶 / 空间名 */
  bucket: string;
  accessKey: string;
  secretKey: string;
  /** STS 临时凭证；长期 AK/SK 留空 */
  sessionToken?: string;
  /** 对外访问域名（CDN / 自定义域名），已归一为不带尾斜杠的 https 地址 */
  publicBaseUrl?: string;
  /**
   * 读取方式：
   *   signed = 私有桶，链接必须签名（默认）；
   *   public = 公共读 / CDN 已配鉴权，直接拼域名。
   */
  accessMode: 'signed' | 'public';
  /** 签名有效期（秒）；留空沿用 SDK 默认 7 天 */
  urlExpiresSeconds?: number;
}
