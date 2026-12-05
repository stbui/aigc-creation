import { RefreshCw, Trash2 } from 'lucide-react';

import { assetThumbUrl } from './api';
import type { ToolAsset, UploadPreviewControls } from './components';
import { Button } from './components';

/**
 * 单图上传后的首帧预览。
 *
 * 图生视频的唯一输入是「起始画面」，因此缩略图不按普通图片工具的小方格拉平，
 * 而是保留原始构图给用户确认。重新上传复用 ToolShell 的替换语义，避免单图位
 * 因「最多 1 张」的额度规则拒绝新文件。
 *
 * 版式与前身 `image-to-video/style.css` 的 `.image-to-video-upload-*` 一一对应：
 * 缩略框 146px（≤640 收到 112px）+ 右侧文件名 / 说明 / 两个次要动作。
 * 棋盘格底用四层渐变画，表示「透明区域按真实构图呈现」。
 */
const UPLOAD_FRAME = [
  'relative block h-auto w-[146px] shrink-0 cursor-zoom-in overflow-hidden rounded-[10px]',
  'border border-[var(--border-soft)] bg-[var(--card-bg)] p-0',
  'bg-[linear-gradient(45deg,var(--surface)_25%,transparent_25%),linear-gradient(-45deg,var(--surface)_25%,transparent_25%),linear-gradient(45deg,transparent_75%,var(--surface)_75%),linear-gradient(-45deg,transparent_75%,var(--surface)_75%)]',
  'bg-[length:16px_16px] bg-[position:0_0,0_8px,0_0,0_8px]',
  'aspect-[4/3] max-[640px]:w-[112px]',
].join(' ');

const ACTION = 'h-[30px] gap-1.25 rounded-[var(--radius-control)] px-2.5 text-xs font-normal';

export function VideoUploadPreview({
  image,
  controls,
}: {
  image: ToolAsset;
  controls: UploadPreviewControls;
}) {
  return (
    <div
      className={`grid w-full grid-cols-[146px_minmax(0,1fr)] items-center gap-3.5 max-[640px]:grid-cols-[112px_minmax(0,1fr)] max-[640px]:gap-2.5${
        controls.uploading ? ' opacity-[0.64]' : ''
      }`}
    >
      <button
        type="button"
        className={UPLOAD_FRAME}
        aria-label="预览首帧图片"
        onClick={() => controls.preview(image)}
      >
        <img
          src={assetThumbUrl(image.url, 720) ?? image.url}
          alt="图生视频首帧"
          draggable={false}
          className="block size-full object-contain"
        />
        <span className="absolute bottom-2 left-2 rounded-full bg-[var(--media-overlay-video)] px-1.75 py-0.5 text-xs leading-[18px] text-[color:var(--on-brand)]">
          首帧
        </span>
      </button>
      <div className="grid min-w-0 gap-1.5">
        <strong
          className="truncate text-[13px] leading-5 font-semibold text-[color:var(--wb-text)]"
          title={image.name}
        >
          {image.name || '首帧图片'}
        </strong>
        <p className="m-0 text-xs leading-[18px] text-[color:var(--text-desc)]">
          这张图片将作为视频的起始画面
        </p>
        <div className="mt-0.5 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className={ACTION}
            disabled={controls.uploading}
            onClick={controls.open}
          >
            <RefreshCw size={13} aria-hidden />
            更换图片
          </Button>
          <Button
            type="button"
            variant="outline"
            className={ACTION}
            disabled={controls.uploading}
            onClick={() => controls.remove(image.id)}
          >
            <Trash2 size={13} aria-hidden />
            移除
          </Button>
        </div>
      </div>
    </div>
  );
}
