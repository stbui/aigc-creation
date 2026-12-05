import { useState } from 'react';
import {
  ICMP_AFTER,
  ICMP_AFTER_LABEL,
  ICMP_AFTER_FILL,
  ICMP_BEFORE,
  ICMP_BEFORE_LABEL,
  ICMP_FRAME,
  ICMP_LINE,
  ICMP_RANGE,
} from './imageCompareClasses';
import { ResultMedia } from './ResultMedia';

/**
 * 原图 / 结果图分割对比。
 *
 * 局部重绘与去水印的结果区共用：结果图作为底层完整显示，原图用
 * clip-path 叠在左半区，拖拽全屏 range 即可改变分割位置。这里只负责
 * 展示，不发起任何生成请求；两张图的尺寸不同时统一 contain，避免对比
 * 过程中出现拉伸或裁切误导用户。
 */
export function ImageCompare({
  beforeUrl,
  beforeAssetId,
  afterUrl,
  afterAssetId,
  beforeLabel = '参考图片',
  afterLabel = '处理结果',
  fill = false,
  className,
}: {
  beforeUrl: string;
  beforeAssetId?: string;
  afterUrl: string;
  afterAssetId?: string;
  beforeLabel?: string;
  afterLabel?: string;
  /** 固定尺寸舞台使用填充模式；普通结果卡保留自然高度。 */
  fill?: boolean;
  className?: string;
}) {
  const [position, setPosition] = useState(50);

  return (
    <figure className={`${ICMP_FRAME}${className ? ` ${className}` : ''}`}>
      <ResultMedia
        url={afterUrl}
        assetId={afterAssetId}
        alt={afterLabel}
        className={fill ? ICMP_AFTER_FILL : ICMP_AFTER}
      />
      <div
        className={ICMP_BEFORE}
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        <ResultMedia
          url={beforeUrl}
          assetId={beforeAssetId}
          alt={beforeLabel}
          className="absolute inset-0 size-full object-contain"
        />
      </div>
      <span className={ICMP_BEFORE_LABEL}>{beforeLabel}</span>
      <span className={ICMP_AFTER_LABEL}>{afterLabel}</span>
      <i className={ICMP_LINE} style={{ left: `${position}%` }} aria-hidden="true" />
      <input
        className={ICMP_RANGE}
        type="range"
        min={0}
        max={100}
        value={position}
        aria-label="调整原图与结果图的对比位置"
        onChange={(event) => setPosition(Number(event.target.value))}
      />
    </figure>
  );
}
