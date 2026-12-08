import { useEffect, useMemo, useRef } from 'react';

import type { TemplateCatalogCategory } from './api';
import { ALL_CATEGORY, ALL_GROUP } from './constants';
import { OutputTabsPane, type OutputTab } from './components';
import type { GalleryItem } from './hooks';
import { filterCatalog, type TemplateEntry } from './utils';
import { TemplateCategoryNav } from './CategoryNav';
import { TemplateGallery } from './Gallery';
import { TemplateGroupNav } from './GroupNav';
import { TemplateHistory } from './History';

interface TemplateShowcaseProps {
  catalog: TemplateCatalogCategory[];
  categoryId: string;
  groupId: string;
  onCategoryChange: (categoryId: string) => void;
  onGroupChange: (groupId: string) => void;
  /** 展平后的全量模板：结果卡回显模板名用 */
  allTemplates: TemplateEntry[];
  selectedTemplateId: string | null;
  onSelectTemplate: (template: TemplateEntry) => void;
  templatesLoading: boolean;
  templatesError: string | null;
  onRetryTemplates: () => void;
  /** 右栏页签：demo = 创作灵感，results = 创作结果 */
  activeTab: OutputTab;
  onTabChange: (tab: OutputTab) => void;
  galleryItems: GalleryItem[];
  galleryLoading: boolean;
  galleryError: string | null;
  onRefreshGallery: () => void;
  onOpenAll: () => void;
  onDeleteResult: (item: GalleryItem) => void;
  onGoCreate: () => void;
}

/**
 * 右栏：顶部「创作灵感 / 创作结果」两个页签。
 *
 * 灵感页放一级 / 二级分类导航 + 模板网格；结果页放原「最近生成」历史条更名后的
 * 创作结果区。外壳复用商品主图 / 商品详情的 `OutputTabsPane`，胶囊页签样式不另写一套。
 */
export function TemplateShowcase({
  catalog,
  categoryId,
  groupId,
  onCategoryChange,
  onGroupChange,
  allTemplates,
  selectedTemplateId,
  onSelectTemplate,
  templatesLoading,
  templatesError,
  onRetryTemplates,
  activeTab,
  onTabChange,
  galleryItems,
  galleryLoading,
  galleryError,
  onRefreshGallery,
  onOpenAll,
  onDeleteResult,
  onGoCreate,
}: TemplateShowcaseProps) {
  const activeCategory = useMemo(
    () => catalog.find((category) => category.id === categoryId) ?? null,
    [catalog, categoryId],
  );

  /** 切换分类 / 分组后回到顶部，避免停在上一组的滚动位置 */
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [categoryId, groupId]);

  const visibleTemplates = useMemo(
    () => filterCatalog(catalog, categoryId, groupId),
    [catalog, categoryId, groupId],
  );

  /** 分类 / 分组筛选导致空网格时，给一个回到全量的出口 */
  const filtered = categoryId !== ALL_CATEGORY || groupId !== ALL_GROUP;
  const showAll = filtered
    ? () => {
        onCategoryChange(ALL_CATEGORY);
        onGroupChange(ALL_GROUP);
      }
    : undefined;

  return (
    <OutputTabsPane
      value={activeTab}
      onChange={onTabChange}
      generationCount={galleryItems.length}
      demoLabel="创作灵感"
      ariaLabel="右栏面板"
      demo={
        <section className="flex h-full min-h-0 min-w-0 flex-1 flex-col bg-[var(--page-bg)] max-[900px]:h-auto max-[900px]:min-h-[560px]" aria-label="写真模板">
          <TemplateCategoryNav catalog={catalog} categoryId={categoryId} onSelect={onCategoryChange} />

          {activeCategory && activeCategory.groups.length > 0 && (
            <TemplateGroupNav groups={activeCategory.groups} groupId={groupId} onChange={onGroupChange} />
          )}

          {/* `tpl-template-scroll` 同时是网格滚动容器：TemplateGallery 用 closest() 取它作 IntersectionObserver 的 root */}
          <div
            className="tpl-template-scroll min-h-0 flex-1 overflow-y-auto pb-5 max-[900px]:overflow-visible max-[900px]:pb-4"
            ref={scrollRef}
          >
            <TemplateGallery
              /* 换分类 / 分组时重挂载：分页条数、大图状态立即归零，不残留上一组 */
              key={`${categoryId}|${groupId}`}
              templates={visibleTemplates}
              selectedId={selectedTemplateId}
              onSelect={onSelectTemplate}
              error={templatesError}
              loading={templatesLoading}
              onRetry={onRetryTemplates}
              onShowAll={showAll}
            />
          </div>
        </section>
      }
      results={
        <TemplateHistory
          items={galleryItems}
          templates={allTemplates}
          loading={galleryLoading}
          error={galleryError}
          onRefresh={onRefreshGallery}
          onOpenAll={onOpenAll}
          onDelete={onDeleteResult}
          onGoCreate={onGoCreate}
        />
      }
    />
  );
}
