import { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import { assetThumbUrl } from '../lib/api';
import { groupContainsTask, type SkuBatchGroup } from '../lib/skuBatches';
import { HP_HISTORY_PANE } from './historyPaneClasses';
import { StateEmpty, StateError, StateLoading } from './StateViews';
import {
  Badge,
  Button,
  Item,
  ItemActions,
  ItemGroup,
  ItemMedia,
  ScrollArea,
  Skeleton,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '../ui';

const PAGE_SIZE = 10;

interface Props {
  items: SkuBatchGroup[];
  loading: boolean;
  error?: string | null;
  activeId?: string | null;
  onOpen: (group: SkuBatchGroup) => void;
  onRestore: (group: SkuBatchGroup) => void;
  onDownload: (group: SkuBatchGroup) => void;
  onRetry: () => void;
}

/**
 * 「创作结果」页签里的历史批次。
 *
 * 右侧与局部重绘同构：页签占据同一位置，不再有独立第三栏、收起态与浮动抽屉。
 * 批次卡走 shadcn `Item`（缩略图 + 悬停动作位），加载 / 失败 / 空态复用全站状态
 * 组件，避免把网络失败渲染成「暂无记录」。分页是显式「加载更多」，不监听滚动 ——
 * 滚动容器由 `ScrollArea` 的 Viewport 持有，在 Root 上挂 `onScroll` 收不到事件。
 *
 * 点击卡片把整批结果送回「创作画布」就地查看，不再打开大图查看器。
 */
export function SkuHistoryContent({
  items,
  loading,
  error,
  activeId,
  onOpen,
  onRestore,
  onDownload,
  onRetry,
}: Props) {
  const [visible, setVisible] = useState(PAGE_SIZE);
  const lastRestoreRef = useRef(0);

  useEffect(() => {
    setVisible((count) => Math.max(PAGE_SIZE, Math.min(count, items.length || PAGE_SIZE)));
  }, [items.length]);

  /** 重新编辑整批会回填表单并打开结果，双击卡片不能重复触发。 */
  const restoreOnce = (group: SkuBatchGroup) => {
    const now = Date.now();
    if (now - lastRestoreRef.current < 500) return;
    lastRestoreRef.current = now;
    onRestore(group);
  };

  return (
    <section
      className={`${HP_HISTORY_PANE} max-[900px]:min-h-[560px] max-[480px]:min-h-[520px]`}
      aria-label="商品SKU图历史记录"
      data-testid="sku-history-content"
    >
      {loading && items.length === 0 ? (
        <StateLoading size="small" tip="历史记录加载中…" />
      ) : error && items.length === 0 ? (
        <StateError compact title="历史记录加载失败" desc={error} onRetry={onRetry} />
      ) : items.length === 0 ? (
        <StateEmpty compact title="暂无历史记录" desc="生成成功的批次会按提交出现在这里。" />
      ) : (
        <ScrollArea className="min-h-0 flex-1">
          <ItemGroup className="grid grid-cols-[repeat(auto-fill,minmax(168px,1fr))] gap-[9px] p-[11px]">
            {items.slice(0, visible).map((group) => {
              const active = Boolean(activeId && groupContainsTask(group, activeId));
              const name = group.label;
              const cover = group.cover;
              return (
                <Item
                  key={group.id}
                  size="sm"
                  className={`group/item relative flex-col flex-nowrap items-stretch gap-0 overflow-hidden rounded-[10px] border p-0 ${
                    active ? 'border-brand/40 ring-1 ring-brand/20' : 'border-border'
                  }`}
                >
                  <ItemMedia className="relative aspect-square w-full shrink-0 overflow-hidden rounded-none bg-muted">
                    <Button
                      type="button"
                      variant="ghost"
                      className="size-full cursor-pointer rounded-none p-0 hover:bg-transparent"
                      aria-label={`在画布中查看 ${name}`}
                      onClick={() => onOpen(group)}
                    >
                      {cover?.url ? (
                        <img
                          src={assetThumbUrl(cover.url, 320) ?? cover.url}
                          alt={`${name}历史结果`}
                          loading="lazy"
                          className="size-full object-cover"
                        />
                      ) : (
                        <Skeleton className="size-full rounded-none" />
                      )}
                    </Button>
                    {group.totalCount > 1 && (
                      <Badge className="pointer-events-none absolute top-1.5 left-1.5">
                        {group.items.length < group.totalCount
                          ? `${group.items.length}/${group.totalCount}`
                          : `${group.totalCount} 款`}
                      </Badge>
                    )}
                  </ItemMedia>
                  <ItemActions className="absolute top-1.5 right-1.5 z-[2] gap-0.5 opacity-0 transition-opacity group-hover/item:opacity-100 group-focus-within/item:opacity-100 [@media(hover:none)]:opacity-100">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          size="icon-xs"
                          className="bg-foreground/55 text-primary-foreground hover:bg-brand"
                          aria-label={`重新编辑 ${name}`}
                          onClick={() => restoreOnce(group)}
                        >
                          <RotateCcw aria-hidden />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>重新编辑整批</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          size="icon-xs"
                          className="bg-foreground/55 text-primary-foreground hover:bg-brand"
                          aria-label={`下载 ${name}`}
                          onClick={() => onDownload(group)}
                        >
                          <Download aria-hidden />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{group.items.length > 1 ? '打包下载整批' : '下载'}</TooltipContent>
                    </Tooltip>
                  </ItemActions>
                </Item>
              );
            })}
          </ItemGroup>
          {visible < items.length && (
            <div className="px-[11px] pb-[11px]">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full border-dashed"
                onClick={() => setVisible((count) => Math.min(items.length, count + PAGE_SIZE))}
              >
                加载更多
              </Button>
            </div>
          )}
        </ScrollArea>
      )}
    </section>
  );
}
