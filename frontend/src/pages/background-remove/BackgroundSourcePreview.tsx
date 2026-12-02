import { useState } from 'react';

import type { ToolAsset } from './components';

/**
 * 原图预览 —— 按图片真实宽高比撑开预览框。
 *
 * 初始按 16:10 占位, 图片加载完成后再用自然尺寸修正, 避免竖图在预览里
 * 被拉扁。`key` 由页面按 url 传入, 换图即重新挂载并重新测量。
 *
 * 2026-11-30 去掉页面 CSS：画幅比改由内联 `aspectRatio` 驱动（仍是同一份
 * 自然尺寸数据，提交给后端的比例也取自这里），外框宽度上限与结果编辑器
 * 的「视口高度反推」口径一致。
 */
export function BackgroundSourcePreview({ image }: { image: ToolAsset }) {
  const [aspect, setAspect] = useState(1.6);

  return (
    <div
      className="background-remove-preview background-remove-source-preview relative flex items-center justify-center overflow-hidden bg-[var(--card-bg)] bg-[linear-gradient(45deg,var(--media-checker-mark)_25%,transparent_25%),linear-gradient(-45deg,var(--media-checker-mark)_25%,transparent_25%),linear-gradient(45deg,transparent_75%,var(--media-checker-mark)_75%),linear-gradient(-45deg,transparent_75%,var(--media-checker-mark)_75%)] bg-[length:24px_24px] bg-[position:0_0,0_12px,12px_-12px,-12px_0]"
      style={{
        aspectRatio: aspect,
        width: 'min(680px, calc(100% - 80px), calc((100vh - var(--workspace-topbar-height) - 144px) * var(--source-aspect, 1.6)))',
        // 宽度公式里的比例与图片自然比例同源，避免测量前后两次布局抖动
        ['--source-aspect' as string]: aspect,
      }}
    >
      <img
        className="size-full object-contain select-none [-webkit-user-drag:none]"
        src={image.url}
        alt={`${image.name} 原图预览`}
        onLoad={(event) => {
          const { naturalWidth, naturalHeight } = event.currentTarget;
          if (naturalWidth > 0 && naturalHeight > 0) setAspect(naturalWidth / naturalHeight);
        }}
      />
    </div>
  );
}
