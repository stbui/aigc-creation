import { describe, expect, it } from 'vitest';
import { thumbnailParam } from './image-process';

/**
 * 缩略图表达式的厂商语法与边界。
 *
 * 表达式必须与签名一起生成：语法错了不会 404，只会得到一张未被缩放的原图，
 * 或者私有桶里一个签名无效的链接。宽度越界一律返回 null，由调用方回落原图。
 */
describe('thumbnailParam', () => {
  it('三家厂商各用自己的图片处理语法', () => {
    expect(thumbnailParam('aliyun', 640)).toBe('image/resize,w_640');
    expect(thumbnailParam('tencent', 640)).toBe('imageMogr2/thumbnail/!640x');
    expect(thumbnailParam('qiniu', 640)).toBe('imageView2/2/w/640');
  });

  it('未登记的厂商返回 null，调用方按无缩略图处理', () => {
    expect(thumbnailParam('huawei', 640)).toBeNull();
    expect(thumbnailParam('', 640)).toBeNull();
  });

  it('宽度四舍五入后进入表达式，字符串数值同样接受', () => {
    expect(thumbnailParam('aliyun', 640.4)).toBe('image/resize,w_640');
    expect(thumbnailParam('aliyun', 640.5)).toBe('image/resize,w_641');
    expect(thumbnailParam('tencent', '320' as unknown as number)).toBe(
      'imageMogr2/thumbnail/!320x',
    );
  });

  it('16–4096 为合法区间，越界与非法数值返回 null', () => {
    expect(thumbnailParam('qiniu', 16)).toBe('imageView2/2/w/16');
    expect(thumbnailParam('qiniu', 4096)).toBe('imageView2/2/w/4096');
    expect(thumbnailParam('qiniu', 15)).toBeNull();
    expect(thumbnailParam('qiniu', 4097)).toBeNull();
    expect(thumbnailParam('qiniu', 0)).toBeNull();
    expect(thumbnailParam('qiniu', Number.NaN)).toBeNull();
    expect(thumbnailParam('qiniu', Number.POSITIVE_INFINITY)).toBeNull();
  });
});
