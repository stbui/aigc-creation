import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './components';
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
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !loading) onCancel();
      }}
    >
      <AlertDialogContent data-testid="admin-password-dialog">
        <AlertDialogHeader>
          <AlertDialogTitle>重置密码</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <p>
              确定要重置 <strong>{target.email}</strong> 的密码吗？旧密码将立即失效，
              系统会生成一次性临时密码，用户首次登录后必须先修改密码。
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>取消</AlertDialogCancel>
          <AlertDialogAction
            disabled={loading}
            onClick={(event) => {
              event.preventDefault();
              onConfirm();
            }}
          >
            {loading ? '重置中…' : '确认重置'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}