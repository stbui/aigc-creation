import { useMemo, useRef, useState } from 'react';
import { Clapperboard, Play, Sparkles, Upload } from 'lucide-react';

import { CloneDemoDialog } from './CloneDemoDialog';
import { cn } from './components';
import { CLONE_DEMO_CATEGORIES, CLONE_DEMOS, type CloneDemo, type CloneDemoCategory } from './modeData';
import { useApp } from './hooks';

/**
 * 视频复刻页签右侧「复刻工作台」示范区：
 * 分类筛选 + 上传原视频入口 + 1/2/3 步骤条 + 上传卡片 + 6 条示范卡片。
 */
export function ClonePanel() {
  const { message } = useApp();
  const [category, setCategory] = useState<CloneDemoCategory>('全部示范');
  const [detail, setDetail] = useState<CloneDemo | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const demos = useMemo(() => {
    if (category === '全部示范') return CLONE_DEMOS;
    if (category === '人货同换') return CLONE_DEMOS.filter((demo) => demo.tag === '产品+人物同换');
    return CLONE_DEMOS.filter((demo) => demo.tag === category);
  }, [category]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto pt-3 pb-5 max-[900px]:overflow-visible">
      <div className="mb-3 flex flex-wrap gap-1.5" role="tablist" aria-label="示范分类">
        {CLONE_DEMO_CATEGORIES.map((item) => {
          const active = category === item;
          return (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={active}
              className={cn(
                'cursor-pointer rounded-full border px-3 py-1 text-xs transition-colors',
                active
                  ? 'border-[var(--brand)] bg-[var(--brand-bg)] font-semibold text-[color:var(--brand-hover)]'
                  : 'border-[var(--border)] bg-[var(--card-bg)] text-[color:var(--text-body)] hover:border-[var(--border-hover)]',
              )}
              onClick={() => {
                setCategory(item);
                if (item !== '全部示范') message.info('按示范分类筛选（静态演示）');
              }}
            >
              {item}
            </button>
          );
        })}
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card-bg)] px-2.5 py-1 text-[11px] text-[color:var(--text-body)]">
          <Sparkles size={12} className="text-[color:var(--brand)]" aria-hidden />
          Gemini 3.5 Flash
          <span className="text-[color:var(--text-desc)]">5～12</span>
        </span>
        <button
          type="button"
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-[var(--wb-text)] px-3.5 text-xs font-semibold text-[color:var(--card-bg)] hover:opacity-90"
          onClick={() => fileRef.current?.click()}
        >
          <Upload size={13} aria-hidden />
          上传原视频
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="video/mp4,video/quicktime,video/*"
          className="hidden"
          aria-label="上传原视频"
          onChange={(event) => {
            if (event.target.files?.length) {
              message.success('已选择原视频（静态演示）');
            }
            event.target.value = '';
          }}
        />
      </div>

      {/* 步骤条 */}
      <div className="mb-3 flex items-center gap-2 rounded-[var(--radius-card)] border border-[var(--border-soft)] bg-[var(--card-bg)] px-3 py-2 text-[11px] text-[color:var(--text-body)]">
        {[
          ['1', '传原视频'],
          ['2', '传替换图'],
          ['3', '复刻生成'],
        ].map(([num, label], index) => (
          <span key={num} className="inline-flex items-center gap-1.5">
            {index > 0 && <span className="text-[color:var(--text-muted)]">›</span>}
            <span className="grid size-4 place-items-center rounded-full bg-[var(--brand-bg)] text-[10px] font-semibold text-[color:var(--brand-hover)]">
              {num}
            </span>
            {label}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 max-[900px]:grid-cols-1">
        {/* 上传参考视频卡 */}
        <button
          type="button"
          className="grid aspect-[16/10] cursor-pointer place-items-center rounded-[var(--radius-card)] border border-dashed border-[var(--border-hover)] bg-[var(--card-bg)] text-center text-[color:var(--text-body)] transition-colors hover:border-[var(--brand)]"
          onClick={() => fileRef.current?.click()}
        >
          <span className="grid justify-items-center gap-1.5">
            <span className="grid size-10 place-items-center rounded-full bg-[var(--surface)] text-[color:var(--text-muted)]">
              <Clapperboard size={18} aria-hidden />
            </span>
            <span className="text-xs font-medium">上传参考视频</span>
            <span className="text-[11px] text-[color:var(--text-desc)]">MP4 / MOV</span>
          </span>
        </button>

        {demos.map((demo) => (
          <article key={demo.id} className="group flex min-w-0 flex-col gap-2">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[var(--radius-card)] bg-[var(--surface-soft)]">
              <img
                src={demo.cover}
                alt={demo.title}
                className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                loading="lazy"
                decoding="async"
              />
              <span
                className="absolute top-2 left-2 grid size-6 place-items-center rounded-full bg-[var(--media-overlay-bg)] text-[color:var(--on-brand)]"
                aria-hidden
              >
                <Play size={11} />
              </span>
              <span className="absolute top-2 right-2 rounded-full bg-[var(--media-overlay-bg)] px-2 py-0.5 text-[11px] leading-4 text-[color:var(--on-brand)]">
                {demo.meta}
              </span>
              <span className="absolute bottom-2 left-2 rounded-full bg-[var(--media-overlay-bg)] px-2 py-0.5 text-[11px] leading-4 text-[color:var(--on-brand)]">
                {demo.badge}
              </span>
              <button
                type="button"
                className="absolute right-2 bottom-2 inline-flex cursor-pointer items-center gap-1 rounded-full border-0 bg-[var(--media-overlay-bg)] px-2.5 py-1 text-[11px] leading-4 font-medium text-[color:var(--on-brand)] hover:bg-[var(--brand)]"
                onClick={() => setDetail(demo)}
              >
                体验拆解
              </button>
            </div>
            <div className="grid gap-0.5">
              <strong className="truncate text-[13px] leading-5 font-semibold text-[color:var(--wb-text)]" title={demo.title}>
                {demo.title}
              </strong>
              <span className="text-[11px] leading-4 text-[color:var(--text-desc)]">{demo.tag}</span>
              <p className="m-0 line-clamp-2 text-[11px] leading-[17px] text-[color:var(--text-muted)]" title={demo.desc}>
                {demo.desc}
              </p>
            </div>
          </article>
        ))}
      </div>

      <CloneDemoDialog
        open={detail !== null}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
        demo={detail}
      />
    </div>
  );
}

