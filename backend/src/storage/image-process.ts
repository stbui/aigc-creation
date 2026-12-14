/**
 * 各厂商的图片处理表达式（只缩不放，原图不变）。
 *
 * 语法各家不同：阿里云用 `x-oss-process` 的取值，腾讯云与七牛把表达式直接
 * 拼进查询串。表达式必须与签名一起生成，否则私有桶拿到的是无效链接。
 * 未登记的厂商返回 null，调用方回落到原图地址。
 */
export function thumbnailParam(vendor: string, width: number): string | null {
  const w = Math.round(Number(width));
  if (!Number.isFinite(w) || w < 16 || w > 4096) return null;
  if (vendor === 'aliyun') return `image/resize,w_${w}`;
  if (vendor === 'tencent') return `imageMogr2/thumbnail/!${w}x`;
  if (vendor === 'qiniu') return `imageView2/2/w/${w}`;
  return null;
}
