import {
  ActionButton,
  AdminDataTable,
  ListError,
  Panel,
} from './components';
import type { AdminColumn } from './components';
import type { UserGroupView } from './types';

interface ListViewProps {
  columns: Array<AdminColumn<UserGroupView>>;
  rows: UserGroupView[];
  loading: boolean;
  error: string | null;
  writable: boolean;
  onRetry: () => void;
  onEdit: (row: UserGroupView) => void;
  onDelete: (row: UserGroupView) => void;
}

/**
 * 分组清单：工具栏 + 表格 + 整表渲染（客户端）。
 *
 * 首次加载不在面板这一层画骨架 —— 表格自带骨架，它按 `columns` 的 width / align
 * 排真实列宽，切换时不会横向重排；面板级的等宽灰条既没有列宽也没有行高。
 * 刷新失败但手上还有上一次的数据：只挂提示，不把整个列表藏起来。
 */
export function ListView({
  columns,
  rows,
  loading,
  error,
  writable,
  onRetry,
  onEdit,
  onDelete,
}: ListViewProps) {
  return (
    <Panel
      title="分组清单"
      note="保存后目录快照与报价缓存同时失效；只刷新其中一个会出现「展示按新倍率、扣费按旧倍率」。"
    >
      {error && rows.length > 0 && <ListError error={error} onRetry={onRetry} />}
      <AdminDataTable<UserGroupView>
        rows={rows}
        columns={columns}
        rowKey={(row) => row.id}
        loading={loading}
        error={rows.length === 0 ? error : null}
        onRetry={onRetry}
        emptyText="没有分组。默认分组由系统维护，通常无需手工创建。"
        minWidth={1020}
      />
    </Panel>
  );
}
