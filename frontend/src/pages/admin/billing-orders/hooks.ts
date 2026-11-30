/**
 * 生成账单的 hook 入口 —— 目录内文件的唯一外部 hook 来源。
 */

export {
  useAdminDetailParam,
  useAdminList,
  useAdminUrlFilterSync,
  useSelectionPrune,
} from '~/admin-ui/components/admin';
export { useAdmin } from '../../../context/AdminContext';
export { useToast } from '~/admin-ui/providers/ToastProvider';
export { useDiscardConfirm, useUnsavedGuard } from '~/admin-ui/components/admin';
