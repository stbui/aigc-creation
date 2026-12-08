import { memo, useMemo, useState } from 'react';
import { Images, Maximize2, RefreshCw, Trash2, TriangleAlert } from 'lucide-react';

import { ImageLightbox, type LightboxItem } from './components';
import { SHIMMER_BG } from './constants';
import {
  assetThumbUrl,
  emptyResultLabel,
  formatCompactDateTime,
  templateIdOf,
  type TemplateEntry,
} from './utils';
import type { GalleryItem } from './hooks';
import { Spinner } from '../../ui';

/**
 * 右栏「创作结果」页签的结果区。
 *
 * 由原来的底部「最近生成」历史条更名而来：模板灵感与创作结果拆成两个页签，
 * 结果区独占右栏，不再挤在模板网格下方。每次提交只产生一张写真，历史卡按单张陈列。
 */
export interface TemplateHistoryProps {
  items: GalleryItem[];
  templates: TemplateEntry[];
  loading: boolean;
  error?: string | null;
  onRefresh: () => void;
  onOpenAll: () => void;
  /** 删除一条结果（与「全部记录」弹窗共用同一确认流程） */
  onDelete: (item: GalleryItem) => void;
  /** 空态出口：切回「创作灵感」选模板 */
  onGoCreate: () => void;
}

/** 结果网格：与模板网格同语言，宽屏 220px 起，窄档收紧保三列 */
const GRID =
  'grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4 max-[1200px]:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] max-[900px]:grid-cols-[repeat(auto-fill,minmax(140px,1fr))] max-[900px]:gap-3';

/** 结果卡外壳：与模板卡一致的圆角白卡 + hover 描边 */
const CARD =
  'group flex flex-col rounded-xl border border-border bg-card px-[7px] pt-[7px] pb-2.5 transition-[border-color,box-shadow] hover:border-[var(--border-hover)] hover:shadow-card';

/** 结果区内的文字动作（全部记录 / 刷新） */
const TEXT_ACTION =
  'inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-xs hover:text-brand-hover disabled:cursor-not-allowed disabled:text-[color:var(--text-desc)] disabled:hover:text-[color:var(--text-desc)]';

/** 结果卡片右上角的图标动作：hover / 聚焦浮现，触屏常驻 */
const CARD_ACTION =
  'absolute top-2 right-2 z-[2] flex size-7 cursor-pointer items-center justify-center rounded-md border-0 bg-white/90 text-foreground opacity-0 shadow-[var(--shadow-1)] transition-[opacity,color] hover:text-brand focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100';

function ResultSkeleton() {
  return (
    <div className={GRID} aria-busy="true" aria-label="创作结果加载中">
      {Array.from({ length: 8 }, (_, index) => (
        <div className={`${CARD} pointer-events-none`} key={index} aria-hidden="true">
          <div className={`aspect-[3/4] rounded-md ${SHIMMER_BG}`} />
          <div className="grid gap-1 px-[3px] pt-[9px]">
            <div className={`h-3 w-[62%] rounded-md ${SHIMMER_BG}`} />
            <div className={`h-2.5 w-[40%] rounded-md ${SHIMMER_BG}`} />
          </div>
        </div>
      ))}
    </div>
  );
}

function TemplateHistoryImpl({
  items,
  templates,
  loading,
  error,
  onRefresh,
  onOpenAll,
  onDelete,
  onGoCreate,
}: TemplateHistoryProps) {
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  const nameOf = useMemo(() => {
    const byId = new Map(templates.map((template) => [template.id, template.name]));
    return (item: GalleryItem) => {
      const id = templateIdOf(item);
      return id ? byId.get(id) : undefined;
    };
  }, [templates]);

  const ready = useMemo(() => items.filter((item) => Boolean(item.url)), [items]);
  const lightbox: LightboxItem[] = useMemo(
    () =>
      ready.map((item) => ({
        id: item.id,
        assetId: item.assetId ?? item.id,
        url: item.url,
        alt: nameOf(item) ? `${nameOf(item)}生成写真` : '生成写真',
        width: item.width,
        height: item.height,
        createdAt: item.createdAt,
        meta: nameOf(item) ? [nameOf(item)!] : undefined,
      })),
    [ready, nameOf],
  );

  const openAt = (item: GalleryItem) => {
    const index = ready.findIndex((entry) => entry.id === item.id);
    if (index >= 0) setPreviewIndex(index);
  };

  return (
    <section
      className="flex min-h-0 flex-1 flex-col rounded-xl bg-card"
      aria-label="创作结果"
    >
      <header className="flex items-center justify-between gap-3 px-5 pt-3 pb-2">
        <strong className="inline-flex items-center gap-2 text-[13px] font-semibold text-foreground">
          创作结果
          {items.length > 0 && (
            <span className="text-xs font-normal text-[color:var(--text-desc)]">
              共 {items.length} 条
            </span>
          )}
        </strong>
        <div className="inline-flex items-center gap-3">
          <button
            type="button"
            className={`${TEXT_ACTION} text-brand`}
            onClick={onOpenAll}
            disabled={items.length === 0}
          >
            全部记录
          </button>
          <button
            type="button"
            className={`${TEXT_ACTION} text-[color:var(--text-body)]`}
            disabled={loading}
            onClick={onRefresh}
          >
            <RefreshCw size={12} />
            {loading ? '刷新中' : '刷新'}
          </button>
        </div>
      </header>

      {error && (
        <p className="tool-submit-notice tool-submit-notice-error mx-5 mb-2">
          历史记录加载失败：{error}
        </p>
      )}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-5 max-[900px]:overflow-visible">
        {loading && items.length === 0 ? (
          <ResultSkeleton />
        ) : items.length === 0 ? (
          <div className="flex min-h-[320px] flex-1 flex-col items-center justify-center gap-2 px-6 py-10 text-center">
            <span className="mb-0.5 flex size-11 items-center justify-center rounded-full bg-brand-bg text-brand">
              <Images size={22} />
            </span>
            <strong className="text-[15px] text-foreground">还没有创作结果</strong>
            <p className="m-0 max-w-[360px] text-[13px] leading-5 text-[color:var(--text-desc)]">
              上传人像照片并选择模板，生成的婚纱写真会陈列在这里，方便回看与继续调整。
            </p>
            <button
              type="button"
              className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 rounded-md border-0 bg-brand px-4 py-[7px] text-[13px] font-semibold text-primary-foreground hover:bg-brand-hover"
              onClick={onGoCreate}
            >
              去选择模板
            </button>
          </div>
        ) : (
          <div className={GRID}>
            {items.map((item) => {
              const name = nameOf(item);
              const ready = Boolean(item.url);
              const failed = item.status === 'failed' || item.status === 'cancelled';
              return (
                <article
                  key={item.id}
                  className={CARD}
                  data-testid={`tpl-result-${item.id}`}
                  data-state={failed ? 'failed' : ready ? 'ready' : 'generating'}
                >
                  <div className="relative aspect-[3/4] overflow-hidden rounded-md bg-[var(--surface-soft)]">
                    {ready ? (
                      <button
                        type="button"
                        className="relative block size-full cursor-zoom-in border-0 bg-transparent p-0"
                        title={name ? `查看${name}生成写真` : '查看生成写真'}
                        aria-label={name ? `查看${name}生成写真大图` : '查看生成写真大图'}
                        onClick={() => openAt(item)}
                      >
                        <img
                          className="block size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          src={assetThumbUrl(item.url, 640) ?? item.url}
                          alt={name ? `${name}生成写真` : '生成写真'}
                          loading="lazy"
                          decoding="async"
                        />
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[var(--media-overlay-soft)] opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--media-overlay-bg)] px-3 py-1.5 text-xs font-semibold text-primary-foreground">
                            <Maximize2 size={12} />
                            查看大图
                          </span>
                        </span>
                      </button>
                    ) : failed ? (
                      <div className="flex size-full flex-col items-center justify-center gap-1.5 p-3 text-center">
                        <span className="flex size-9 items-center justify-center rounded-full bg-danger-soft text-danger-text">
                          <TriangleAlert size={18} />
                        </span>
                        <strong className="text-[13px] text-foreground">
                          {item.status === 'cancelled' ? '已取消生成' : '生成失败'}
                        </strong>
                        <span className="text-xs leading-4 text-[color:var(--text-desc)]">
                          可删除该记录后重新生成
                        </span>
                      </div>
                    ) : (
                      <div
                        className={`flex size-full flex-col items-center justify-center gap-2 p-3 text-center ${SHIMMER_BG}`}
                        role="status"
                        aria-label={name ? `正在生成${name}` : '正在生成'}
                      >
                        <Spinner />
                        <span className="text-xs text-[color:var(--text-desc)]">正在生成…</span>
                      </div>
                    )}
                    <button
                      type="button"
                      className={`${CARD_ACTION}${failed ? ' opacity-100' : ''}`}
                      aria-label={name ? `删除${name}生成记录` : '删除生成记录'}
                      title="删除记录"
                      onClick={() => onDelete(item)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="grid gap-0.5 px-[3px] pt-[9px]">
                    <strong
                      className="truncate text-sm leading-5 font-semibold text-foreground"
                      title={name ?? '写真模板'}
                    >
                      {name ?? '写真模板'}
                    </strong>
                    <span className="truncate text-xs leading-4 text-[color:var(--text-desc)]">
                      {item.createdAt
                        ? formatCompactDateTime(item.createdAt, { fallback: '刚刚' })
                        : failed
                          ? emptyResultLabel(item)
                          : '生成中'}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {previewIndex !== null && lightbox.length > 0 && (
        <ImageLightbox
          items={lightbox}
          index={Math.min(previewIndex, lightbox.length - 1)}
          onIndexChange={setPreviewIndex}
          onClose={() => setPreviewIndex(null)}
        />
      )}
    </section>
  );
}

export const TemplateHistory = memo(TemplateHistoryImpl);
