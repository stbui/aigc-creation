/**
 * 限时活动的 hook 入口 —— 目录内文件的唯一外部 hook 来源。
 */

export { useDeleteTarget } from '~/admin-ui/hooks/useDeleteTarget';
export { useAdminUrlFilterSync } from '~/admin-ui/components/admin';
export { useAdmin } from '../../../context/AdminContext';
export { useToast } from '~/admin-ui/providers/ToastProvider';
export { useDiscardConfirm, useUnsavedGuard } from '~/admin-ui/components/admin';
export { useCapabilities } from '~/hooks/useCapabilities';
export { useAdminResource } from '~/admin-ui/components/admin';

export {
  useZodForm,
  useAdminForm,
  useAdminSubmit,
} from '~/admin-ui/components/admin';
