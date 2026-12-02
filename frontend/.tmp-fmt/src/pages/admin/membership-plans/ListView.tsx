import { Plus } from 'lucide-react';
import {
  ActionButton,
  EmptyState,
  ListError,
  RefreshButton,
  SkeletonCards,
} from './components';
import { PlanCard } from './PlanCard';
import type { AdminMembershipPlan } from './types';

interface ListViewProps {
  rows: AdminMembershipPlan[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  writable: boolean;
  saving: boolean;
  onCreate: () => void;
  onEdit: (row: AdminMembershipPlan) => void;
  onToggle: (row: AdminMembershipPlan) => void;
  onDelete: (row: AdminMembershipPlan) => void;
}

/** 卡片网格的栅格：四列断点与骨架共用，避免两处各写一份而漂移。 */
const GRID_CLASS = 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4';

/**
 * 会员套餐列表。
 *
 * 套餐是量级个位到几十的商品目录，用卡片网格而不是表格：运营要比价格与权益，
 * 一屏并排四张比一行行读快。不做服务端分页，也不做勾选批量 —— 上下架与删除
 * 都是逐条确认的动作。
 *
 * 三态分工：首次加载（还没拿到过数据）出同构骨架；首次失败出 `ListError`；
 * 拿到了但是空列表出带新建入口的空态。刷新失败由页面的 `StaleError` 承担，
 * 不把已有内容藏起来。
 */
export function ListView({
  rows,
  loading,
  error,
  onRetry,
  writable,
  saving,
  onCreate,
  onEdit,
  onToggle,
  onDelete,
}: ListViewProps) {
  return (
    <section className="mb-4" aria-labelledby="admin-membership-plans-list-title">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2
          id="admin-membership-plans-list-title"
          className="m-0 font-semibold text-[13px] text-foreground"
        >
          全部会员套餐
        </h2>
        <div className="flex shrink-0 items-center gap-2">
          <RefreshButton loading={loading} onRefresh={onRetry} />
          {writable && (
            <ActionButton size="sm" icon={Plus} onClick={onCreate}>
              新建套餐
            </ActionButton>
          )}
        </div>
      </div>

      {loading && rows.length === 0 ? (
        <SkeletonCards count={8} className="mt-0" gridClassName={GRID_CLASS} />
      ) : error && rows.length === 0 ? (
        <ListError error={error} onRetry={onRetry} />
      ) : !loading && rows.length === 0 ? (
        <EmptyState
          title="还没有会员套餐。新建一个套餐，C 端价目表才会出现可订阅项。"
          action={
            writable ? (
              <ActionButton size="sm" onClick={onCreate}>
                新建套餐
              </ActionButton>
            ) : undefined
          }
        />
      ) : (
        <div
          data-testid="admin-plan-grid"
          aria-busy={loading}
          className={`grid gap-3 ${GRID_CLASS} ${loading ? 'opacity-60' : ''}`}
        >
          {rows.map((row) => (
            <PlanCard
              key={row.id}
              row={row}
              writable={writable}
              saving={saving}
              onEdit={() => onEdit(row)}
              onToggle={() => onToggle(row)}
              onDelete={() => onDelete(row)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
