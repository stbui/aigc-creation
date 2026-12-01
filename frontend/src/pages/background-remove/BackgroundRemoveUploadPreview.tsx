import { Upload } from 'lucide-react';

import { assetThumbUrl } from './api';
import type { ToolAsset } from './components';
import { Button } from './components';

interface BackgroundRemoveUploadPreviewProps {
  image: ToolAsset;
  uploading: boolean;
  onPreview: () => void;
  onOpen: () => void;
}

/**
 * 上传位里的原图预览：查看大图与重新上传。
 *
 * 2026-11-30 页面样式表删除后的改写：原来是 160px 缩略图 + 88px 次要按钮，
 * 现在改用 shadcn `Button`（缩略图是 `variant="outline"` 的图标按钮，
 * 「重新上传」是 `variant="secondary"` 的 40px 按钮）。e2e 仍按
 * `.background-source-preview` / `.background-source-reupload` 取盒子尺寸，
 * 这两个 class 作为测试锚点保留在元素上。
 */
export function BackgroundRemoveUploadPreview({
  image,
  uploading,
  onPreview,
  onOpen,
}: BackgroundRemoveUploadPreviewProps) {
  return (
    <div
      className={`background-source-row flex h-40 w-full items-center justify-center gap-6 max-[901px]:gap-3${
        uploading ? ' pointer-events-none opacity-[0.72]' : ''
      }`}
    >
      <Button
        type="button"
        variant="outline"
        className="background-source-preview size-40 shrink-0 overflow-hidden rounded-[var(--radius-control)] bg-[var(--surface)] p-0 hover:bg-[var(--surface)] max-[901px]:size-[min(160px,48vw)]"
        aria-label="预览待处理图片"
        onClick={onPreview}
      >
        <img
          className="block size-full object-cover"
          src={assetThumbUrl(image.url, 320) ?? image.url}
          alt="待处理图片"
          draggable={false}
        />
      </Button>
      <Button
        type="button"
        variant="secondary"
        className="background-source-reupload h-10 w-[88px] shrink-0 gap-1.5 rounded-[6px] bg-[var(--border-soft)] px-3 text-sm font-normal text-[color:var(--text-body)] hover:bg-[var(--tool-surface-6)]"
        disabled={uploading}
        onClick={onOpen}
      >
        <Upload size={14} aria-hidden />
        重新上传
      </Button>
      {/* 上传中给出读屏提示，避免按钮禁用时看不出原因 */}
      {uploading && (
        <span className="sr-only" role="status">
          正在上传，请稍候
        </span>
      )}
    </div>
  );
}