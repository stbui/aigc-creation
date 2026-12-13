/**
 * AdminInvoicesPage 的本地工具函数。
 */

/** 分 → 元（统一实现在 admin-ui/lib/format.ts） */
export { formatYuanPlain as yuan, formatDateTime } from '~/admin-ui/components/admin';
export { adminOrderDetailHref, adminUserHref } from '../../../lib/admin-links';

/** react-query 的错误是 `unknown`；页面只要一段可展示的文案。 */
export function queryErrorMessage(error: unknown, fallback: string): string | null {
  if (!error) return null;
  return error instanceof Error ? error.message : fallback;
}
