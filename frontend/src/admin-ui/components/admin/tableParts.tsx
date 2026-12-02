/**
 * 数据表格的零件：对齐枚举、首屏骨架、分页条、排序串解析。
 *
 * 从 `table.tsx` 拆出 —— 表格本体已经是「状态投影 + 行渲染」的长函数，
 * 骨架与分页条只是同一份列定义的两处投影，放在一起读不动。
 */

import { cn } from '../../lib/cn';
import {
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  Pagination as PaginationRoot,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '../ui/pagination';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Separator } from '../ui/separator';
import { Skeleton } from '../ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import type { AdminColumn } from './table';

/** 列对齐：表头与表体共用。 */
export const ALIGN_CLASS = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
} as const;

/**
 * 计算右侧固定列的吸附位置。
 *
 * 固定列必须从最右侧开始累加，而且只能计算“当前可见”的列；如果把隐藏列
 * 也算进去，滚动表格会在固定列之间留下不可见的空隙。骨架与真实表格共用
 * 这个函数，避免两个投影各自维护一套偏移算法。
 */
export function getFixedRightOffsets<T extends { fixed?: 'right'; key: string; width?: number }>(
  columns: T[],
): Map<string, number> {
  let offset = 0;
  const result = new Map<string, number>();
  for (const column of [...columns].reverse()) {
    if (column.fixed !== 'right') continue;
    result.set(column.key, offset);
    offset += column.width ?? 0;
  }
  return result;
}

/** 分页契约；`AdminDataTable` 直接把它挂到 `pagination` 属性上。 */
export interface AdminPagination {
  current: number;
  pageSize: number;
  total: number;
  onChange: (page: number, pageSize: number) => void;
  unit?: string;
}

/** `field:asc` → `[field, dir]`；无法解析时视为未排序。 */
export function parseSort(sort: string | null): [string | null, 'asc' | 'desc'] {
  if (!sort) return [null, 'desc'];
  const [field, dir] = sort.split(':');
  return [field || null, dir === 'asc' ? 'asc' : 'desc'];
}

/**
 * 首屏骨架：**用真实表格骨架**，不是几根等宽灰条。
 *
 * 之前的做法是 flex 行 + 等宽 `flex-1` 灰条，与真实表格的列宽毫无关系 ——
 * 数据到位时表格按 `AdminColumn.width` 重排，页面会横向跳一下，列宽大的
 * 表（模型清单、调用记录）跳得最明显。改用同一套 `Table` 骨架后，列宽由
 * 浏览器按同一份 `width` 计算，切换时宽度一致。
 */
export function TableSkeleton({
  rows,
  columns,
  selectable,
  minWidth,
  fixedLayout,
  rowH,
}: {
  rows: number;
  columns: AdminColumn<unknown>[];
  selectable: boolean;
  minWidth?: number;
  fixedLayout: boolean;
  rowH: string;
}) {
  const fixedRightOffsets = getFixedRightOffsets(columns);
  const skeletonRows = Array.from({ length: rows }, (_, rowIndex) => `skeleton-row-${rowIndex}`);

  return (
    <div className="py-3" data-testid="admin-page-loading">
      <div data-testid="admin-table-scroll" className="relative overflow-x-auto">
        <Table
          className={cn('text-[13px]', fixedLayout && 'table-fixed')}
          style={minWidth ? { minWidth } : undefined}
        >
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              {selectable && (
                <TableHead className="w-9 bg-surface-muted px-2 py-2">
                  <Skeleton className="size-3.5" />
                </TableHead>
              )}
              {columns.map((column) => (
                <TableHead
                  key={column.key}
                  scope="col"
                  className={cn(
                    // 与真实表头同一份底色（table.tsx）：骨架切到实数据时不跳色
                    'h-9 whitespace-nowrap bg-surface-muted px-3 text-[13px] font-semibold text-foreground',
                    ALIGN_CLASS[column.align ?? 'left'],
                    column.fixed === 'right' && 'sticky',
                  )}
                  style={
                    column.fixed === 'right'
                      ? {
                          width: column.width,
                          right: fixedRightOffsets.get(column.key) ?? 0,
                        }
                      : column.width
                        ? { width: column.width }
                        : undefined
                  }
                >
                  <Skeleton className="h-3" style={{ width: '60%' }} />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {skeletonRows.map((rowKey) => (
              <TableRow key={rowKey} className={cn('border-border-row hover:bg-transparent', rowH)}>
                {selectable && (
                  <TableCell className="px-2">
                    <Skeleton className="size-3.5" />
                  </TableCell>
                )}
                {columns.map((column) => (
                  <TableCell
                    key={column.key}
                    className={cn(
                      'px-3 align-middle',
                      column.fixed === 'right' && 'sticky bg-card',
                    )}
                    style={
                      column.fixed === 'right'
                        ? {
                            right: fixedRightOffsets.get(column.key) ?? 0,
                            width: column.width,
                          }
                        : undefined
                    }
                  >
                    <Skeleton className="h-3.5" style={{ width: '70%' }} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">加载中…</p>
    </div>
  );
}

/** 生成 shadcn 分页链接：页数较多时保留首尾与当前页附近的定位。 */
function getPageItems(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, 'ellipsis', total];
  if (current >= total - 3)
    return [1, 'ellipsis', total - 4, total - 3, total - 2, total - 1, total];
  return [1, 'ellipsis', current - 1, current, current + 1, 'ellipsis', total];
}

/** 分页条：总数 + 每页条数 + 上一页 / 下一页。翻页动作由调用方回传后端。 */
export function TablePager({
  pagination,
  totalPages,
  canPrevious,
  canNext,
  onPrevious,
  onNext,
}: {
  pagination: AdminPagination;
  totalPages: number;
  canPrevious: boolean;
  canNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  const current = Math.min(pagination.current, totalPages);
  const start = pagination.total === 0 ? 0 : (current - 1) * pagination.pageSize + 1;
  const end = Math.min(current * pagination.pageSize, pagination.total);
  const pages = getPageItems(current, totalPages);

  return (
    <div className="flex flex-col gap-3 px-4 pb-3 pt-3">
      <Separator className="bg-border-row" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground tabular-nums">
          显示 {start}–{end}，共 {pagination.total} {pagination.unit ?? '条'}
        </span>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            每页
            <Select
              value={String(pagination.pageSize)}
              onValueChange={(next) => pagination.onChange(1, Number(next))}
            >
              <SelectTrigger size="sm" aria-label="每页条数" className="w-[68px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="admin-portal admin-scope rounded-[8px] border-border bg-card shadow-none [&_[data-slot=select-item]]:text-[13px]">
                <SelectGroup>
                  {[20, 50, 100].map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          <PaginationRoot aria-label="分页">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  aria-label="上一页"
                  aria-disabled={!canPrevious}
                  onClick={(event) => {
                    event.preventDefault();
                    if (canPrevious) onPrevious();
                  }}
                />
              </PaginationItem>
              {pages.map((page, index) =>
                page === 'ellipsis' ? (
                  <PaginationItem key={`ellipsis-${index}`}>
                    <PaginationEllipsis />
                  </PaginationItem>
                ) : (
                  <PaginationItem key={page}>
                    <PaginationLink
                      href="#"
                      isActive={page === current}
                      aria-label={`第 ${page} 页`}
                      onClick={(event) => {
                        event.preventDefault();
                        if (page !== current) pagination.onChange(page, pagination.pageSize);
                      }}
                    >
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                ),
              )}
              <PaginationItem>
                <PaginationNext
                  href="#"
                  aria-label="下一页"
                  aria-disabled={!canNext}
                  onClick={(event) => {
                    event.preventDefault();
                    if (canNext) onNext();
                  }}
                />
              </PaginationItem>
            </PaginationContent>
          </PaginationRoot>
        </div>
      </div>
    </div>
  );
}
