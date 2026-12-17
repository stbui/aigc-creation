import { useState } from 'react';
import { Copy, Play, X } from 'lucide-react';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  cn,
} from './components';
import type { VideoTemplate } from './constants';
import { useApp } from './hooks';

interface TemplatePreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: VideoTemplate | null;
  onUseTemplate: (template: VideoTemplate) => void;
}

/** 模板预览弹窗：左侧媒体播放区 + 右侧素材引用 / 完整提示词 / 一键做同款。 */
export function TemplatePreviewDialog({
  open,
  onOpenChange,
  template,
  onUseTemplate,
}: TemplatePreviewDialogProps) {
  const { message } = useApp();
  const [activeAsset, setActiveAsset] = useState(0);
  if (!template) return null;

  const [tag, model] = template.model.split(' · ');
  const sourceAssets = template.assets.length > 0 ? template.assets : [template.cover];
  const assetCount = template.assetCount;
  const assets = Array.from({ length: assetCount }, (_, index) => index);

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(template.prompt);
      message.success('已复制完整提示词');
    } catch {
      message.info('复制失败，请手动选择文本');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-[rgba(0,0,0,0.72)]"
        className="grid h-[min(560px,86vh)] w-[min(860px,calc(100vw-32px))] max-w-none grid-cols-[minmax(0,1fr)_280px] gap-0 overflow-hidden rounded-[14px] border-0 bg-[var(--card-bg)] p-0 sm:max-w-[860px]"
      >
        <DialogTitle className="sr-only">{template.title}</DialogTitle>
        <DialogDescription className="sr-only">
          模板预览、素材引用与完整提示词
        </DialogDescription>

        {/* 左侧媒体区（真实预览视频，封面作 poster） */}
        <div className="relative overflow-hidden bg-black">
          {template.video ? (
            <video
              key={template.video}
              src={template.video}
              poster={template.cover}
              className="size-full object-contain"
              autoPlay
              muted
              loop
              playsInline
              controls
            />
          ) : (
            <>
              <img
                src={sourceAssets[activeAsset] ?? template.cover}
                alt={`${template.title} 预览`}
                className="size-full object-contain"
              />
              <span className="absolute top-1/2 left-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[var(--media-overlay-bg)] text-[color:var(--on-brand)]">
                <Play size={22} aria-hidden />
              </span>
            </>
          )}
        </div>

        {/* 右侧信息区 */}
        <div className="flex min-h-0 flex-col">
          <div className="flex items-start justify-between gap-2 px-4 pt-4">
            <strong className="text-[15px] leading-5 font-bold text-[color:var(--wb-text)]">
              {template.title}
            </strong>
            <button
              type="button"
              aria-label="关闭预览"
              className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-[color:var(--text-muted)] hover:text-[color:var(--wb-text)]"
              onClick={() => onOpenChange(false)}
            >
              <X size={15} aria-hidden />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 px-4 pt-2">
            <span className="inline-flex h-[22px] items-center rounded-[5px] bg-[var(--surface)] px-2 text-[11px] text-[color:var(--text-body)]">
              {tag}
            </span>
            <span className="inline-flex h-[22px] items-center rounded-[5px] bg-[var(--surface)] px-2 text-[11px] text-[color:var(--text-body)]">
              {model}
            </span>
            <span className="inline-flex h-[22px] items-center rounded-[5px] bg-[var(--surface)] px-2 text-[11px] text-[color:var(--text-body)] tabular-nums">
              {template.duration} · {template.ratio}
            </span>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[color:var(--text-body)]">
                输入素材 ({assetCount})
              </span>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {assets.map((index) => (
                <button
                  key={index}
                  type="button"
                  aria-pressed={activeAsset === index}
                  className="grid cursor-pointer gap-1 border-0 bg-transparent p-0"
                  onClick={() => setActiveAsset(index)}
                >
                  <span
                    className={cn(
                      'aspect-[4/3] overflow-hidden rounded-[6px] border bg-cover bg-center',
                      activeAsset === index
                        ? 'border-[var(--text-strong)] ring-1 ring-[var(--text-strong)]'
                        : 'border-[var(--border-soft)]',
                    )}
                    style={{
                      backgroundImage: `url(${sourceAssets[index] ?? template.cover})`,
                    }}
                    aria-hidden
                  />
                  <span className="text-center text-[11px] text-[color:var(--text-desc)]">
                    @图{index + 1}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs font-medium text-[color:var(--text-body)]">完整提示词</span>
              <button
                type="button"
                className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-full border-0 bg-transparent px-1.5 text-[11px] text-[color:var(--text-desc)] hover:text-[color:var(--wb-text)]"
                onClick={() => void copyPrompt()}
              >
                <Copy size={12} aria-hidden />
                复制
              </button>
            </div>
            <div className="mt-1.5 max-h-[190px] overflow-y-auto rounded-[10px] bg-[var(--surface)] p-3 text-xs leading-5 whitespace-pre-wrap text-[color:var(--text-body)]">
              {template.prompt}
            </div>
          </div>

          <div className="p-4 pt-3">
            <Button
              type="button"
              className="h-10 w-full rounded-full bg-[var(--text-strong)] text-[13px] font-semibold text-[color:var(--card-bg)] hover:opacity-90"
              onClick={() => {
                onUseTemplate(template);
                onOpenChange(false);
              }}
            >
              一键做同款
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
