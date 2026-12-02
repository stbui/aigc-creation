import { ConfirmDialog } from './components';
import type { AdminUserRow } from './types';

/**
 * 重置密码确认。
 *
 * 重置后旧密码立即失效，系统生成一次性临时密码并强制用户首登改密。
 * 结果弹框（`UserPasswordConfirm`）只在确认并成功后才出现。
 */
export function UserPasswordConfirm({
  target,
  loading,
  onCancel,
  onConfirm,
}: {
  target: AdminUserRow;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <ConfirmDialog
      open
      testId="admin-password-dialog"
      title="重置密码"
      description={
        <p>
          确定要重置 <strong>{target.email}</strong> 的密码吗？旧密码将立即失效，
          系统会生成一次性临时密码，用户首次登录后必须先修改密码。
        </p>
      }
      confirmText={loading ? '重置中…' : '确认重置'}
      loading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
