import { BatchDeleteDialog } from '~/admin-ui/components/admin';

/** 服务端约定的确认词与单次上限。 */
export const BATCH_DELETE_CONFIRM = '删除';
export const BATCH_DELETE_LIMIT = 20;

export function BatchDeleteUsersDialog({
  count,
  loading,
  onCancel,
  onConfirm,
}: {
  count: number;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <BatchDeleteDialog
      open
      testId="admin-batch-delete-dialog"
      count={count}
      maxCount={BATCH_DELETE_LIMIT}
      loading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
