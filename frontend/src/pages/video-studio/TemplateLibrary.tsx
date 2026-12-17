import { useMemo, useRef, useState } from 'react';
import { Clapperboard, ImageOff, Play } from 'lucide-react';

import { ClonePanel } from './ClonePanel';
import { TemplatePreviewDialog } from './TemplatePreviewDialog';
import { Button, cn } from './components';
import {
  TEMPLATE_CATEGORIES,
  VIDEO_TEMPLATES,
  type CreationItem,
  type TemplateCategory,
  type VideoTemplate,
} from './constants';
import { filterTemplates } from './utils';

interface TemplateLibraryProps {
  tab: 'clone' | 'templates' | 'creations';
  onTabChange: (tab: 'clone' | 'templates' | 'creations') => void;
  /** 视频复刻页签下右侧多出「复刻工作台」tab */
  showCloneTab?: boolean;
  category: TemplateCategory;
  onCategoryChange: (category: TemplateCategory) => void;
  onUseTemplate: (template: VideoTemplate) => void;
  creations: readonly CreationItem[];
  signedIn: boolean;
  onLoginClick: () => void;
}

const GRID = 'vs-cards grid gap-[18px]';
const CARD = 'group flex min-w-0 flex-col gap-[9px]';

/**
 * 右侧模板库（参考页静态交互复刻）。
 *
 * 页签：预制视频模板 25 / 我的创作；分类 chips；模板卡片（封面、时长角标、
 * 素材角标、做同款、标题、模型、提示词摘要）。「做同款」把提示词灌入工作台。
 */
export function TemplateLibrary({
  tab,
  onTabChange,
  showCloneTab = false,
  category,
  onCategoryChange,
  onUseTemplate,
  creations,
  signedIn,
  onLoginClick,
}: TemplateLibraryProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<VideoTemplate | null>(null);

  const templates = useMemo(() => filterTemplates(VIDEO_TEMPLATES, category), [category]);

  const selectCategory = (next: TemplateCategory) => {
    onCategoryChange(next);
    scrollRef.current?.scrollTo({ top: 0 });
  };

  return (
    <section
      id="video-template-library"
      className="flex h-full min-h-0 min-w-0 flex-col bg-[var(--page-bg)] max-[900px]:h-auto"
      aria-label="视频模板库"
    >
      {/* 顶部页签 */}
      <div className="flex shrink-0 items-center gap-[22px] border-b border-[var(--border-soft)] px-6 pt-[54px] max-[900px]:pt-3">
        {showCloneTab && (
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'clone'}
            className={cn(
              'inline-flex cursor-pointer items-center gap-1.5 border-0 border-b-2 bg-transparent px-0 pt-1 pb-[13px] text-sm transition-colors',
              tab === 'clone'
                ? 'border-b-[var(--text-strong)] font-semibold text-[color:var(--wb-text)]'
                : 'border-b-transparent text-[color:var(--text-desc)] hover:text-[color:var(--wb-text)]',
            )}
            onClick={() => onTabChange('clone')}
          >
            复刻工作台
          </button>
        )}
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'templates'}
          className={cn(
            'inline-flex cursor-pointer items-center gap-1.5 border-0 border-b-2 bg-transparent px-0 pt-1 pb-[13px] text-sm transition-colors',
            tab === 'templates'
              ? 'border-b-[var(--text-strong)] font-semibold text-[color:var(--wb-text)]'
              : 'border-b-transparent text-[color:var(--text-desc)] hover:text-[color:var(--wb-text)]',
          )}
          onClick={() => onTabChange('templates')}
        >
          预制视频模板
          <span className="inline-flex h-[17px] items-center rounded-full bg-[var(--surface)] px-1.5 text-[11px] font-semibold text-[color:var(--text-desc)] tabular-nums">
            {VIDEO_TEMPLATES.length}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'creations'}
          className={cn(
            'inline-flex cursor-pointer items-center gap-1.5 border-0 border-b-2 bg-transparent px-0 pt-1 pb-[13px] text-sm transition-colors',
            tab === 'creations'
              ? 'border-b-[var(--text-strong)] font-semibold text-[color:var(--wb-text)]'
              : 'border-b-transparent text-[color:var(--text-desc)] hover:text-[color:var(--wb-text)]',
          )}
          onClick={() => onTabChange('creations')}
        >
          我的创作
        </button>
      </div>

      {showCloneTab && tab === 'clone' ? (
        <div className="flex min-h-0 flex-1 flex-col px-6">
          <ClonePanel />
        </div>
      ) : (
        <div
          data-template-scroll
          ref={scrollRef}
          className="min-h-0 flex-1 overflow-y-auto px-6 pt-4 pb-9 max-[900px]:overflow-visible"
        >
          {tab === 'templates' ? (
            <>
              {/* 分类 chips */}
              <div
                className="mb-4 flex flex-wrap items-center gap-1"
                role="tablist"
                aria-label="模板分类"
              >
                {TEMPLATE_CATEGORIES.map((item) => {
                  const active = category === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={cn(
                        'inline-flex h-[30px] cursor-pointer items-center rounded-full px-3 text-[13px] transition-colors',
                        active
                          ? 'bg-[var(--text-strong)] font-semibold text-[color:var(--card-bg)]'
                          : 'bg-transparent font-medium text-[color:var(--text-desc)] hover:text-[color:var(--wb-text)]',
                      )}
                      onClick={() => selectCategory(item)}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>

              {templates.length === 0 ? (
                <div className="grid min-h-[280px] place-items-center rounded-[var(--radius-card)] border border-dashed border-[var(--border)] bg-[var(--card-bg)] text-center text-[color:var(--text-desc)]">
                  <div className="grid gap-2">
                    <ImageOff size={28} className="mx-auto" aria-hidden />
                    <p className="m-0 text-[13px]">该分类下暂无模板</p>
                  </div>
                </div>
              ) : (
                <div className={GRID}>
                  {templates.map((template) => (
                    <TemplateCard
                      key={template.id}
                      template={template}
                      onUse={() => onUseTemplate(template)}
                      onPreview={() => setPreview(template)}
                    />
                  ))}
                </div>
              )}
            </>
          ) : creations.length === 0 ? (
            <div className="grid min-h-[320px] place-items-center rounded-[var(--radius-card)] border border-dashed border-[var(--border)] bg-[var(--card-bg)] px-6 text-center">
              <div className="grid justify-items-center gap-3">
                <Clapperboard size={30} className="text-[color:var(--brand)]" aria-hidden />
                <strong className="text-sm leading-5 font-semibold text-[color:var(--wb-text)]">
                  {signedIn ? '历史创作' : '登录查看历史创作'}
                </strong>
                <Button
                  type="button"
                  size="sm"
                  className="h-8 rounded-[var(--radius-control)] px-4 text-xs"
                  onClick={onLoginClick}
                >
                  {signedIn ? '查看我的作品' : '一键登录'}
                </Button>
              </div>
            </div>
          ) : (
            <div className={GRID}>
              {creations.map((item) => (
                <article key={item.id} className={CARD}>
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[var(--radius-card)] bg-[var(--surface-soft)]">
                    <img
                      src={item.cover}
                      alt={item.prompt}
                      className="size-full object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="absolute right-2 top-2 rounded-full bg-[var(--media-overlay-bg)] px-2 py-0.5 text-[11px] text-[color:var(--on-brand)]">
                      {item.summary}
                    </span>
                  </div>
                  <p className="m-0 line-clamp-2 text-xs leading-4 text-[color:var(--text-body)]">
                    {item.prompt}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      <TemplatePreviewDialog
        open={preview !== null}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
        template={preview}
        onUseTemplate={onUseTemplate}
      />
    </section>
  );
}

function TemplateCard({
  template,
  onUse,
  onPreview,
}: {
  template: VideoTemplate;
  onUse: () => void;
  onPreview: () => void;
}) {
  const [previewing, setPreviewing] = useState(false);
  return (
    <article className={CARD} data-testid={`video-template-${template.id}`}>
      <div className="relative aspect-[16/10] overflow-hidden rounded-[14px] bg-[var(--text-strong)]">
        <button
          type="button"
          className="absolute inset-0 cursor-pointer border-0 bg-transparent p-0"
          aria-label={`预览：${template.title}`}
          onMouseEnter={() => setPreviewing(true)}
          onMouseLeave={() => setPreviewing(false)}
          onClick={onPreview}
        >
          <img
            src={template.cover}
            alt={`${template.title} 模板预览`}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
            decoding="async"
          />
          {previewing && template.video && (
            <video
              className="absolute inset-0 size-full object-cover"
              src={template.video}
              poster={template.cover}
              muted
              autoPlay
              loop
              playsInline
            />
          )}
        </button>
        <span
          className="pointer-events-none absolute top-2.5 left-2.5 grid size-[26px] place-items-center rounded-full bg-[var(--media-overlay-bg)] text-[color:var(--on-brand)]"
          aria-hidden
        >
          <Play size={11} />
        </span>
        <span className="pointer-events-none absolute top-2.5 right-2.5 inline-flex h-5 items-center rounded-full bg-[var(--media-overlay-bg)] px-2 text-[11px] font-medium leading-4 text-[color:var(--on-brand)]">
          {template.duration}
        </span>
        <span className="pointer-events-none absolute bottom-2.5 left-2.5 flex items-center gap-1.5">
          <span className="flex items-center">
            {(template.assets.length > 0 ? template.assets : [template.cover])
              .slice(0, 3)
              .map((asset, index) => (
                <span
                  key={asset + index}
                  className={cn(
                    'size-[26px] overflow-hidden rounded-[7px] border-[1.5px] border-[var(--card-bg)] bg-cover bg-center shadow-[var(--shadow-1)]',
                    index > 0 && '-ml-2.5',
                  )}
                  style={{ backgroundImage: `url(${asset})` }}
                  aria-hidden
                />
              ))}
          </span>
          <span className="inline-flex h-5 items-center rounded-full bg-[var(--media-overlay-bg)] px-2 text-[11px] font-medium leading-4 text-[color:var(--on-brand)]">
            {template.assetCount} 素材
          </span>
        </span>
        <button
          type="button"
          className="absolute right-2.5 bottom-2.5 inline-flex h-7 cursor-pointer items-center rounded-full border-0 bg-[var(--media-overlay-bg)] px-3 text-xs font-semibold text-[color:var(--on-brand)] transition-colors hover:bg-[var(--brand)]"
          aria-label={`做同款：${template.title}`}
          onClick={onUse}
        >
          做同款
        </button>
      </div>
      <div className="flex flex-col gap-[3px] px-0.5">
        <div className="flex items-center gap-2.5 min-[901px]:justify-between">
          <strong
            className="truncate text-[13.5px] leading-[1.35] font-[560] text-[color:var(--wb-text)]"
            title={template.title}
          >
            {template.title}
          </strong>
          <span
            className="truncate text-xs leading-[19px] text-[color:var(--text-muted)] min-[901px]:max-w-[60%] min-[901px]:shrink-0"
            title={template.model}
          >
            {template.model}
          </span>
        </div>
        <p
          className="m-0 line-clamp-1 text-xs leading-[1.45] text-[color:var(--text-muted)]"
          title={template.prompt}
        >
          {template.prompt}
        </p>
      </div>
    </article>
  );
}
