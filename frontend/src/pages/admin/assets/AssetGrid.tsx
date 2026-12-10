import {
  ActionButton,
  Card,
  CardContent,
  CardDescription,
  CardTitle,
  CheckboxField,
  EmptyState,
  ListError,
  Pagination,
  SkeletonBar,
  ToneBadge,
} from './components';
import { AssetThumb } from './AssetThumb';
import { useMarqueeSelect } from './useMarqueeSelect';
import { assetLabel, cn, fmtBytes, generationLine, thumbSrc } from './utils';
import type { AssetRow } from './constants';

/**
 * 素材列表的网格视图。
 *
 * 网格用来「扫图」：一页 60 张，勾选直接叠在缩略图左上角，点图打开大图预览，
 * 在网格上拖拽可框选（交互细节见 `useMarqueeSelect`）；图片不加圆角，避免裁掉
 * 画面四角影响判断。单张下架 / 删除在大图预览里操作。
 * 空态 / 加载 / 失败在本组件内收口，页面只负责取数与写操作。
 */
export function AssetGrid({
  items,
  loading,
  error,
  page,
  pageSize,
  total,
  selected,
  selectable,
  hasFilter,
  onRetry,
  onResetFilters,
  onToggleSelected,
  onSelectMany,
  onPreview,
  onPageChange,
}: {
  items: AssetRow[];
  loading: boolean;
  error: string | null;
  page: number;
  pageSize: number;
  total: number;
  selected: string[];
  selectable: boolean;
  hasFilter: boolean;
  onRetry: () => void;
  onResetFilters: () => void;
  onToggleSelected: (id: string, checked: boolean) => void;
  onSelectMany: (ids: string[]) => void;
  onPreview: (id: string) => void;
  onPageChange: (page: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const { gridRef, marquee, onPointerDown, shouldSuppressClick } = useMarqueeSelect({
    enabled: selectable,
    selected,
    onSelectMany,
  });

  if (loading && items.length === 0) {
    /* 面板外壳已经是实的，只替内容行；骨架保持网格形态，避免首屏塌成几条灰线 */
    return (
      <ul
        className="grid list-none gap-3 p-0 [grid-template-columns:repeat(auto-fill,minmax(150px,1fr))]"
        aria-busy="true"
        aria-live="polite"
      >
        {Array.from({ length: 12 }).map((_, index) => (
          <li key={index}>
            <Card className="h-full gap-0 overflow-hidden rounded-none border-border bg-card py-0 shadow-none">
              <SkeletonBar className="aspect-square w-full rounded-none" />
              <CardContent className="flex flex-col gap-1.5 px-2 pb-2 pt-1.5">
                <SkeletonBar className="h-3 w-2/3" />
                <SkeletonBar className="h-3 w-1/2" />
                <SkeletonBar className="h-3 w-4/5" />
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    );
  }
  if (error && items.length === 0) {
    return <ListError error={error} onRetry={onRetry} />;
  }
  if (items.length === 0) {
    return (
      <EmptyState
        title={hasFilter ? '没有符合条件的素材' : '暂无素材'}
        description={
          hasFilter
            ? '没有符合当前筛选条件的素材。清除筛选后可查看全部素材。'
            : '暂无素材。用户上传或生成图片后，会在这里出现。'
        }
        action={
          hasFilter ? (
            <ActionButton variant="secondary" onClick={onResetFilters}>
              清除筛选
            </ActionButton>
          ) : undefined
        }
      />
    );
  }

  return (
    <>
      <div className="relative">
        <ul
          ref={gridRef}
          className={cn(
            'm-0 grid list-none gap-3 p-0 [grid-template-columns:repeat(auto-fill,minmax(150px,1fr))]',
            loading && 'opacity-60',
            selectable && 'select-none',
          )}
          aria-label="素材列表"
          aria-busy={loading}
          onPointerDown={selectable ? onPointerDown : undefined}
        >
          {items.map((a) => {
            const checked = selected.includes(a.id);
            return (
              <li
                key={a.id}
                data-testid="admin-asset-cell"
                data-asset-id={a.id}
                data-status={a.status}
                className="relative"
              >
                <Card
                  className={cn(
                    'group h-full gap-0 overflow-hidden rounded-none border py-0 shadow-none transition-colors',
                    checked
                      ? 'border-border-strong ring-1 ring-ring/20'
                      : 'border-border hover:border-border-strong',
                    a.status === 'hidden' && 'opacity-75',
                  )}
                >
                  {/* 媒体区通铺不圆角：裁掉画面四角会影响「这图行不行」的判断 */}
                  <div className="relative aspect-square overflow-hidden bg-muted">
                    <button
                      type="button"
                      className="block size-full cursor-pointer outline-none transition-[filter] hover:brightness-95 focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring"
                      aria-label={`查看大图：${assetLabel(a)}`}
                      onClick={() => {
                        // 框选松手会补发一次 click，别让它顺手打开最后一张大图
                        if (shouldSuppressClick()) return;
                        onPreview(a.id);
                      }}
                    >
                      <AssetThumb
                        className="size-full transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:transform-none"
                        src={thumbSrc(a.sourceUrl, 320)}
                        alt={`${assetLabel(a)}缩略图`}
                        format={a.format}
                      />
                    </button>

                    {selectable && (
                      <span
                        data-marquee-ignore
                        className="absolute left-2 top-2 flex size-6 items-center justify-center rounded-md bg-background/90 ring-1 ring-foreground/10 backdrop-blur-sm"
                      >
                        <CheckboxField
                          ariaLabel={`选择 ${assetLabel(a)}`}
                          checked={checked}
                          onChange={(next) => onToggleSelected(a.id, next)}
                        />
                      </span>
                    )}

                    {a.status === 'hidden' && (
                      <ToneBadge tone="warn" className="absolute right-2 top-2">
                        已下架
                      </ToneBadge>
                    )}
                  </div>

                  <CardContent className="flex flex-col gap-1 px-2 pt-1.5 pb-2">
                    <CardTitle
                      className="truncate text-[13px] leading-4 font-medium"
                      title={assetLabel(a)}
                    >
                      {assetLabel(a)}
                    </CardTitle>
                    <CardDescription
                      className="truncate text-[12px] leading-4 tabular-nums"
                      title={`文件大小：${fmtBytes(a.sizeBytes)}`}
                    >
                      文件大小：{fmtBytes(a.sizeBytes)}
                    </CardDescription>
                    {a.generation && (
                      <CardDescription
                        className="truncate text-[12px] leading-4"
                        title={generationLine(a.generation)}
                      >
                        {generationLine(a.generation)}
                      </CardDescription>
                    )}
                    <CardDescription
                      className="truncate text-[12px] leading-4"
                      title={`${a.ownerEmail} · 项目分类：${a.projectName}`}
                    >
                      {a.ownerEmail} · 项目分类：{a.projectName}
                    </CardDescription>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>

        {marquee && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-20 border border-border-strong bg-surface-muted"
            style={marquee}
          />
        )}
      </div>

      {total > 0 && (
        <div className="mt-3 flex items-center justify-end border-t border-border-row pt-3">
          <Pagination
            page={Math.min(page, totalPages)}
            totalPages={totalPages}
            // 翻页必须清空选择：否则会对看不见的行执行批量下架/删除
            onChange={onPageChange}
            previousLabel="上一页"
            nextLabel="下一页"
            aria-label="素材分页"
          />
        </div>
      )}
    </>
  );
}
