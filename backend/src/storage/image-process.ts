/**
 * 对象存储的图片处理参数（签名时作为 `x-oss-process` 的取值）。
 *
 * 阿里云 OSS 支持按查询参数实时缩放，原图不变；该参数必须和其它查询参数
 * 一起进入 SigV4 待签串，预签名地址才有效。其他厂商的处理语法不同，
 * 未登记的厂商返回 null，调用方回落到原图地址。
 */
export function imageProcessParam(vendor: string, width: number): string | null {
  const w = Math.round(Number(width));
  if (!Number.isFinite(w) || w < 16 || w > 4096) return null;
  if (vendor === 'aliyun') return `image/resize,w_${w}`;
  return null;
}
