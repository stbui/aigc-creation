import { useState } from 'react';
import { ImagePlus, Sparkles, Trash2 } from 'lucide-react';

import { ImageLightbox, type LightboxItem } from '../../components/ImageLightbox';
import { ToolEmptyState } from '../../components/ToolEmptyState';
import { assetThumbUrl } from '../../lib/api';
import { Spinner } from '../../ui';
import type { GalleryItem } from './hooks';

interface ResultListProps {
  items: GalleryItem[];
  loading: boolean;
  error?: string | null;
  emptyDesc?: string;
  onMakeSame: (item: GalleryItem) => void;
  onDelete: (item: GalleryItem) => void;
}

const RESULT_LIST =
  'grid min-h-0 flex-1 grid-cols-5 content-start gap-x-3 gap-y-4 overflow-y-auto rounded-[var(--radius-panel)] bg-card px-4 [@media(max-width:1100px)]:grid-cols-4 [@media(max-width:900px)]:overflow-visible [@media(max-width:760px)]:grid-cols-3 [@media(max-width:560px)]:grid-cols-2 [@media(max-width:380px)]:grid-cols-1';
const RESULT_ITEM = 'flex min-w-0 flex-col gap-2 border-b border-[var(--border-soft)] pb-3';
const GENERATED_MEDIA =
  'relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-soft)] bg-[var(--surface)] text-xs text-[color:var(--text-desc)]';
const SOURCE_MEDIA =
  'relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] text-xs text-[color:var(--text-desc)]';
const ACTION_BUTTON =
  'inline-flex h-7 w-full min-w-0 items-center justify-center gap-1 rounded-[var(--radius-control)] border border-[var(--border-soft)] bg-transparent px-1.5 text-xs font-medium whitespace-nowrap text-[color:var(--text-body)] transition-colors hover:border-[var(--brand-light)] hover:bg-[var(--brand-bg)] hover:text-[color:var(--brand)] disabled:cursor-not-allowed disabled:opacity-45';

function sourceAssetsOf(item: GalleryItem) {
  if (item.inputAssets?.length) return item.inputAssets;
  return (item.inputUrls ?? []).map((url, index) => ({
    id: `${item.id}:input:${index}`,
    url,
  }));
}

function lightboxItemsOf(item: GalleryItem): LightboxItem[] {
  const items: LightboxItem[] = [];
  if (item.url) {
    items.push({
      id: item.id,
      assetId: item.assetId ?? item.id,
      url: item.url,
      alt: '生成图片',
      width: item.width ?? undefined,
      height: item.height ?? undefined,
      createdAt: item.createdAt,
      meta: ['生成图片'],
    });
  }
  sourceAssetsOf(item).forEach((source, index) => {
    items.push({
      id: `${item.id}:input:${index}`,
      assetId: source.id,
      url: source.url,
      alt: '上传图片',
      meta: ['上传图片'],
    });
  });
  return items;
}

function StatusMedia({ item }: { item: GalleryItem }) {
  if (item.url) {
    return (
      <img
        src={assetThumbUrl(item.url, 960, true)}
        alt="生成图片"
        className="block h-full w-full object-contain"
        loading="lazy"
      />
    );
  }
  if (item.status === 'failed' || item.status === 'cancelled') {
    return <span className="text-[color:var(--danger-soft-text)]">生成失败</span>;
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      <ImagePlus size={16} />
      生成图片
    </span>
  );
}

function SourceMedia({ item, onPreview }: { item: GalleryItem; onPreview: () => void }) {
  const sources = sourceAssetsOf(item);
  if (sources.length === 0) return <span>上传图片</span>;
  return (
    <button
      type="button"
      className={`${SOURCE_MEDIA} cursor-pointer transition-[border-color] hover:border-[var(--brand-light)]`}
      aria-label="查看上传图片"
      onClick={onPreview}
    >
      <img
        src={assetThumbUrl(sources[0].url, 180, true)}
        alt="上传图片"
        className="block h-full w-full object-contain"
        loading="lazy"
      />
      {sources.length > 1 && (
        <span className="absolute right-1 bottom-1 rounded-[var(--radius-tag)] bg-[color-mix(in_srgb,var(--text-strong)_72%,transparent)] px-1 text-[10px] leading-4 text-[color:var(--card-bg)]">
          +{sources.length - 1}
        </span>
      )}
    </button>
  );
}

export function OutfitFlatLayResultList({
  items,
  loading,
  error,
  emptyDesc,
  onMakeSame,
  onDelete,
}: ResultListProps) {
  const [preview, setPreview] = useState<{ items: LightboxItem[]; index: number } | null>(null);

  const openPreview = (item: GalleryItem, target: 'generated' | 'source') => {
    const lightboxItems = lightboxItemsOf(item);
    const index = target === 'generated' ? 0 : item.url ? 1 : 0;
    if (lightboxItems.length === 0 || index >= lightboxItems.length) return;
    setPreview({ items: lightboxItems, index });
  };

  if (loading && items.length === 0) {
    return (
      <section className="flex min-h-0 flex-1 items-center justify-center rounded-[var(--radius-panel)] bg-card">
        <Spinner />
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="flex min-h-0 flex-1 rounded-[var(--radius-panel)] bg-card">
        <ToolEmptyState title="效果图预览" desc={emptyDesc} />
      </section>
    );
  }

  return (
    <section className={RESULT_LIST} data-testid="outfit-result-list">
      {error && (
        <p className="tool-submit-notice tool-submit-notice-error">历史生成图片加载失败：{error}</p>
      )}
      {items.map((item) => {
        const isPending = item.status === 'queued' || item.status === 'running';
        const sourceCount = sourceAssetsOf(item).length;
        return (
          <article className={RESULT_ITEM} key={item.id} data-testid="outfit-result-item">
            <button
              type="button"
              className={`${GENERATED_MEDIA} ${item.url ? 'cursor-pointer' : 'cursor-default'}`}
              aria-label={item.url ? '查看生成图片' : isPending ? '生成图片' : '生成失败'}
              onClick={() => item.url && openPreview(item, 'generated')}
            >
              <StatusMedia item={item} />
            </button>
            <div className="flex min-w-0 items-start gap-2">
              <SourceMedia item={item} onPreview={() => openPreview(item, 'source')} />
              <div className="grid min-w-0 flex-1 gap-1">
                <button
                  type="button"
                  className={ACTION_BUTTON}
                  data-testid="outfit-result-make-same"
                  aria-label="制作同款"
                  title="制作同款"
                  disabled={isPending || sourceCount === 0}
                  onClick={() => onMakeSame(item)}
                >
                  <Sparkles size={12} />
                  制作同款
                </button>
                <button
                  type="button"
                  className={`${ACTION_BUTTON} hover:border-[var(--danger-soft-text)] hover:bg-[var(--danger-soft-bg)] hover:text-[color:var(--danger-soft-text)]`}
                  data-testid="outfit-result-delete"
                  aria-label="删除"
                  title="删除"
                  disabled={isPending}
                  onClick={() => onDelete(item)}
                >
                  <Trash2 size={12} />
                  删除
                </button>
              </div>
            </div>
          </article>
        );
      })}

      {preview && (
        <ImageLightbox
          items={preview.items}
          index={Math.min(preview.index, preview.items.length - 1)}
          onIndexChange={(index) =>
            setPreview((current) => (current ? { ...current, index } : current))
          }
          onClose={() => setPreview(null)}
        />
      )}
    </section>
  );
}
