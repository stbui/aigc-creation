import { ArrowLeft, Copy, Sparkles, X } from 'lucide-react';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  cn,
} from './components';
import type { CloneDemo } from './modeData';
import { useApp } from './hooks';

interface CloneDemoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  demo: CloneDemo | null;
}

/** 视频复刻「体验拆解」详情（静态交互版）。 */
export function CloneDemoDialog({ open, onOpenChange, demo }: CloneDemoDialogProps) {
  const { message } = useApp();
  if (!demo) return null;

  const assetCount = Math.max(1, Number.parseInt(demo.meta, 10) || 4);
  const shots = Math.max(1, Number.parseInt(demo.badge, 10) || 3);
  const assets = Array.from({ length: Math.min(assetCount, 8) }, (_, index) => index);
  const shotList = Array.from({ length: shots }, (_, index) => index);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      message.success('已复制提示词');
    } catch {
      message.info('复制失败，请手动选择文本');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-[rgba(0,0,0,0.72)]"
        className="grid max-h-[88vh] w-[min(920px,calc(100vw-32px))] max-w-none grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-[16px] border-0 bg-[var(--card-bg)] p-0 sm:max-w-[920px]"
      >
        <DialogTitle className="sr-only">{demo.title}</DialogTitle>
        <DialogDescription className="sr-only">
          视频复刻体验拆解详情
        </DialogDescription>

        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-soft)] px-4 py-3">
          <button
            type="button"
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border-0 bg-[var(--surface)] px-2.5 text-xs text-[color:var(--text-body)] hover:text-[color:var(--wb-text)]"
            onClick={() => onOpenChange(false)}
          >
            <ArrowLeft size={13} aria-hidden />
            返回
          </button>
          <strong className="min-w-0 truncate text-sm font-bold text-[color:var(--wb-text)]">
            {demo.title}
          </strong>
          <span className="inline-flex h-6 items-center gap-1 rounded-full border border-[var(--border-soft)] px-2 text-[11px] text-[color:var(--text-body)]">
            <Sparkles size={11} className="text-[color:var(--brand)]" aria-hidden />
            Gemini 3.5 Flash
          </span>
          <span className="inline-flex h-6 items-center rounded-full bg-[var(--surface)] px-2 text-[11px] text-[color:var(--text-desc)]">
            重新拆解 7～13
          </span>
          <button
            type="button"
            aria-label="关闭体验拆解"
            className="ml-auto grid size-6 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-[color:var(--text-muted)] hover:text-[color:var(--wb-text)]"
            onClick={() => onOpenChange(false)}
          >
            <X size={15} aria-hidden />
          </button>
        </div>

        <div className="min-h-0 overflow-y-auto p-4">
          {/* 步骤条 */}
          <div className="flex flex-wrap items-center gap-2 rounded-[10px] bg-[var(--surface)] px-3 py-2 text-[11px] text-[color:var(--text-body)]">
            {[
              ['1', '原视频'],
              ['2', `替换图 (${assetCount})`],
              ['3', `分镜 (${shots})`],
              ['4', '生成'],
            ].map(([num, label], index) => (
              <span key={num} className="inline-flex items-center gap-1.5">
                {index > 0 && <span className="text-[color:var(--text-muted)]">›</span>}
                <span className="grid size-4 place-items-center rounded-full bg-[var(--card-bg)] text-[10px] font-semibold text-[color:var(--text-body)]">
                  {num}
                </span>
                {label}
              </span>
            ))}
          </div>

          <div className="mt-3 grid gap-3 md:grid-cols-[220px_minmax(0,1fr)]">
            <div className="grid content-start gap-2">
              <div className="relative aspect-[9/16] overflow-hidden rounded-[12px] bg-black">
                {demo.video ? (
                  <video
                    key={demo.video}
                    src={demo.video}
                    poster={demo.cover}
                    className="size-full object-contain"
                    autoPlay
                    muted
                    loop
                    playsInline
                    controls
                  />
                ) : (
                  <img src={demo.cover} alt={demo.title} className="size-full object-cover opacity-90" />
                )}
                <span className="pointer-events-none absolute bottom-10 left-2 rounded-full bg-[var(--media-overlay-bg)] px-2 py-0.5 text-[10px] text-[color:var(--on-brand)]">
                  {demo.meta}
                </span>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" className="h-7 flex-1 text-[11px]" onClick={() => message.info('换视频（静态演示）')}>
                  换视频
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 flex-1 text-[11px]" onClick={() => message.info('替换素材（静态演示）')}>
                  替换素材
                </Button>
              </div>
            </div>

            <div className="grid content-start gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[color:var(--wb-text)]">替换素材</span>
                <span className="text-[11px] text-[color:var(--text-desc)]">{assetCount} 张</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {assets.map((index) => (
                  <span key={index} className="grid justify-items-center gap-1">
                    <span
                      className="size-12 rounded-[7px] border border-[var(--border-soft)] bg-cover bg-center"
                      style={{ backgroundImage: `url(${demo.cover})`, backgroundPosition: `${index * 40}% 50%` }}
                      aria-hidden
                    />
                    <span className="text-[10px] text-[color:var(--text-desc)]">@图{index + 1}</span>
                  </span>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[color:var(--wb-text)]">总提示词</span>
                <button
                  type="button"
                  className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-full border-0 bg-transparent px-1.5 text-[11px] text-[color:var(--text-desc)] hover:text-[color:var(--wb-text)]"
                  onClick={() => void copy(demo.desc)}
                >
                  <Copy size={12} aria-hidden />
                  复制
                </button>
              </div>
              <div className="max-h-[150px] overflow-y-auto rounded-[10px] bg-[var(--surface)] p-3 text-xs leading-5 whitespace-pre-wrap text-[color:var(--text-body)]">
                {demo.desc}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[color:var(--wb-text)]">逐镜剧本</span>
                <span className="text-[11px] text-[color:var(--text-desc)]">{shots} 镜</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {shotList.map((index) => (
                  <span key={index} className="rounded-full bg-[var(--surface)] px-2 py-1 text-[11px] text-[color:var(--text-body)]">
                    镜 {index + 1}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-soft)] px-4 py-3">
          <span className="text-[11px] text-[color:var(--text-desc)]">
            Seedance 2.5 · {demo.meta.split(' · ')[0]} · 9:16 · {assetCount} 图
          </span>
          <div className="ml-auto flex items-center gap-2">
            {['分镜生成', '视频精调', '复刻生成'].map((label, index) => (
              <button
                key={label}
                type="button"
                className={cn(
                  'inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-xs font-semibold',
                  index === 2
                    ? 'border-0 bg-[var(--text-strong)] text-[color:var(--card-bg)]'
                    : 'border border-[var(--border)] bg-[var(--card-bg)] text-[color:var(--wb-text)]',
                )}
                onClick={() => message.info(`${label}（静态演示）`)}
              >
                {label}
                {index === 2 && <span className="tabular-nums opacity-80">445</span>}
              </button>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
