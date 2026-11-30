import {
  ActionButton,
  EmptyState,
  ListError,
  Pagination,
  RefreshButton,
  SelectField,
  SkeletonCards,
} from './components';
import { cn } from './utils';
import { ProductCard } from './ProductCard';
import { ProductStats } from './ProductStats';
import type { AdminProduct } from './types';

interface ListViewProps {
  /** 当前页卡片数据 */
  pageRows: AdminProduct[];
  /** 筛选后的总条数（分页 total 用） */
  total: number;
  /** 统计卡的完整目录，不受筛选影响 */
  statsSource: AdminProduct[];
  page: number;
  pageSize: number;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  writable: boolean;
  /** 有 `product.delete` 才出现删除按钮 */
  deletable: boolean;
  saving: boolean;
  filtered: boolean;
  onClearFilter: () => void;
  onCreate: () => void;
  onEdit: (row: AdminProduct) => void;
  onToggle: (row: AdminProduct) => void;
  onDelete: (row: AdminProduct) => void;
  onPageChange: (page: number, pageSize: number) => void;
}

const PAGE_SIZE_OPTIONS = [20, 50, 100].map((size) => ({
  value: String(size),
  label: String(size),
}));

/** 商品卡片列表：统计卡 + 三态 + 卡片网格 + 客户端分页。 */
export function ListView({
  pageRows,
  total,
  statsSource,
  page,
  pageSize,
  loading,
  error,
  onRetry,
  writable,
  deletable,
  saving,
  filtered,
  onClearFilter,
  onCreate,
  onEdit,
  onToggle,
  onDelete,
  onPageChange,
}: ListViewProps) {
  return (
    <>
      <ProductStats rows={statsSource} />

      {loading && pageRows.length === 0 ? (
        <SkeletonCards
          count={8}
          className="mt-0"
          gridClassName="grid-cols-1 md:grid-cols-2 xl:grid-cols-4"
        />
      ) : error && pageRows.length === 0 ? (
        <ListError error={error} onRetry={onRetry} />
      ) : !loading && pageRows.length === 0 ? (
        <EmptyState
          title={
            filtered
              ? '当前筛选下没有商品。换个关键词或清除筛选看看。'
              : '还没有商品。新建一个积分包，C 端结算页才会出现可购买项。'
          }
          action={
            filtered ? (
              <ActionButton variant="secondary" size="sm" onClick={onClearFilter}>
                清除筛选
              </ActionButton>
            ) : writable ? (
              <ActionButton size="sm" onClick={onCreate}>
                新建商品
              </ActionButton>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="m-0 font-semibold text-[13px] text-foreground">全部商品</h2>
            <div className="flex shrink-0 items-center gap-2">
              <RefreshButton loading={loading} onRefresh={onRetry} />
              {writable && (
                <ActionButton size="sm" onClick={onCreate}>
                  新建商品
                </ActionButton>
              )}
            </div>
          </div>
          <div
            data-testid="admin-product-grid"
            aria-busy={loading}
            className={cn(
              'grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4',
              loading && 'opacity-60',
            )}
          >
            {pageRows.map((row) => (
              <ProductCard
                key={row.id}
                row={row}
                writable={writable}
                deletable={deletable}
                saving={saving}
                onEdit={() => onEdit(row)}
                onToggle={() => onToggle(row)}
                onDelete={() => onDelete(row)}
              />
            ))}
          </div>

          {total > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">共 {total} 个商品</span>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  每页
                  <SelectField
                    className="w-[72px]"
                    ariaLabel="每页条数"
                    value={String(pageSize)}
                    onChange={(next) => {
                      if (next) onPageChange(1, Number(next));
                    }}
                    options={PAGE_SIZE_OPTIONS}
                  />
                </div>
                <Pagination
                  page={page}
                  totalPages={Math.max(1, Math.ceil(total / pageSize))}
                  onChange={(page) => onPageChange(page, pageSize)}
                />
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
