/**
 * 图片载入的唯一入口。
 *
 * 抠图编辑器、智能扩图与邀请海报三处此前各写一份 `new Image()` 包装：
 * 是否设置 `crossOrigin`、`decoding` 与失败文案各不相同，改一处容易漏另外两处。
 * 这里只做包装，不碰 canvas 与 CORS 重试策略（那是各调用方的业务）。
 */

export interface LoadImageOptions {
  /** 需要用 canvas 读像素时开启；签名图床未必返回 ACAO。 */
  crossOrigin?: boolean;
  /** 加载失败时的文案；各场景提示不同，未给时用通用文案。 */
  errorMessage?: string;
}

/** 载入图片，resolve 后 `naturalWidth` / `naturalHeight` 可用。 */
export function loadImage(url: string, options: LoadImageOptions = {}): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    if (options.crossOrigin) image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(options.errorMessage ?? '图片加载失败'));
    image.src = url;
  });
}

/** 只读原图尺寸；加载成功但尺寸为 0 也视为失败。 */
export function loadImageSize(url: string): Promise<{ width: number; height: number }> {
  return loadImage(url, { errorMessage: '无法读取原图尺寸，请重新上传后再试' }).then((image) => {
    if (image.naturalWidth > 0 && image.naturalHeight > 0) {
      return { width: image.naturalWidth, height: image.naturalHeight };
    }
    throw new Error('无法读取原图尺寸');
  });
}
