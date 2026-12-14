/**
 * AdminInvoicesPage 的本地工具函数。
 */

/** 分 → 元（统一实现在 admin-ui/lib/format.ts） */
export { formatYuanPlain as yuan, formatDateTime } from '~/admin-ui/components/admin';
export { adminOrderDetailHref, adminUserHref } from '../../../lib/admin-links';

export { queryErrorMessage } from '~/admin-ui/lib/queryErrorMessage';
