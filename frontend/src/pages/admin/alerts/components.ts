/**
 * 告警模块的共享控件入口（按 `docs/design/standards/frontend-module-conventions.md`）。
 *
 * 只 re-export 来自 `~/admin-ui/components/admin` 的共享控件与常量；内部文件统一从本文件
 * 取，不直接连 `~/components`。
 */
export { ALERT_SEVERITY_META, alertTime } from '~/admin-ui/components/admin';

export {
  Badge,
  Button,
  EmptyState,
  ListError,
  PageHeader,
  Panel,
  AdminPageRoot,
  RefreshButton,
  Segmented,
  SkeletonBody,
  StatCards,
  StaleError,
  WorkQueue,
  WorkQueueSection,
} from '~/admin-ui/components/admin/internal';
