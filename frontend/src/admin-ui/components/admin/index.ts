/**
 * 后台页面组件层 —— 后台页面唯一取件入口。
 *
 * 策略：本目录持有后台专属复合组件（数据表格 / 表单字段 / 展示件 / 浮层 / 骨架），
 * 一律用 shadcn 原子件（`../ui/*`）与 TanStack Table 组合；barrel 显式列出导出，
 * 不做 `export *` 透传。
 *
 * 分组：
 *   - `./internal.ts` —— 页面目录组合层的内部原子件出口，页面不直接取件；
 *   - `./`           —— 本目录复合组件（StatusTag / SelectField / Notice 等）；
 *   - `admin-ui/hooks/` —— 列表 / 单资源 / URL 同步 / 未保存拦截等数据逻辑；
 *   - `admin-ui/lib/`   —— 格式化 / 密度 / 类名合并；
 *   - `admin-ui/providers/` —— toast、二次确认、tooltip 上下文；
 *   - `shell/`       —— 外壳与全局搜索。
 *
 * 页面接入：业务页面统一从 `~/admin-ui/components/admin` 取件，并用 `AdminPageRoot`
 * 包裹内容区。唯一例外是外壳不可用时的 `AdminLoadError` / `AdminLoading` / `NoAdminAccess`。
 */
export { cn } from '../../lib/cn';

/* ── 数据逻辑 ── */
export {
  useAdminList,
  useAdminResource,
  invalidateAdminResourceCache,
  useAdminUrlFilterSync,
  useAdminDetailParam,
} from '../../hooks/useAdminList';
export { useSelectionPrune } from '../../hooks/useSelection';
export { useAdminExport } from '../../hooks/useAdminExport';
export { useWriteLock, type WriteRun } from '../../hooks/useWriteLock';
export { useDeleteTarget, type DeleteTargetOptions } from '../../hooks/useDeleteTarget';
export { useDiscardConfirm, useUnsavedGuard } from '../../hooks/useUnsavedGuard';
export {
  useZodForm,
  useAdminForm,
  useAdminSubmit,
  type AdminForm,
} from '../../hooks/useZodForm';
export { useDetailData } from './detail-data';

/* ── 格式化 ── */
export {
  formatDateTime,
  formatDate,
  formatTime,
  formatMonthDayTime,
  formatHm,
  formatDuration,
  formatRelative,
  formatYuan,
  formatYuanPlain,
  formatYuanGrouped,
  formatDecimal,
  formatBytes,
  formatNumber,
} from '../../lib/format';

/* ── 查询状态与查询参数 ── */
export { queryErrorMessage } from '../../lib/queryErrorMessage';
export {
  optionalString,
  numberParam,
  dayStartIso,
  dayEndIso,
} from '../../lib/listParams';

/* ── 列表筛选 ── */
export {
  ALL_DATE_VALUE,
  DATE_PRESET_OPTIONS,
  activeDatePreset,
  dateRangeForPreset,
  dateValue,
  type DatePresetOption,
} from '../../lib/datePresets';

/* ── 页面骨架与内容块 ── */
export {
  AdminPageRoot,
  PageHeader,
  Panel,
  StatCard,
  StatCards,
  Segmented,
  type StatCardItem,
} from './blocks';
export { AdminAsyncState, EmptyState, ListError, StaleError } from './states';
export { WorkQueue, WorkQueueSection } from './workQueue';
export { AdminPage, AdminTabs } from './page';
export { SaveBar, DetailSection, BatchBar } from './layout';

/* ── 展示件 ── */
export {
  StatusTag,
  Notice,
  MiniStat,
  Descriptions,
  Meter,
  Pagination,
  FilterBar,
  FilterActions,
  AppliedFilters,
  type AppliedFilter,
  type TagTone,
} from './feedback';
export { ContextBanner } from './context-banner';
export { TrendBarChart } from './chart';

/* ── 表单与控制 ── */
export {
  FormField,
  TextField,
  TextAreaField,
  NumberField,
  SelectField,
  ClearableField,
  type SelectFieldOption,
  type Tone,
} from './forms';
export {
  SwitchField,
  CheckboxField,
  RangeField,
  SegmentedTabs,
  SegmentedGroup,
} from './choice-fields';
export {
  ControlledTextField,
  ControlledTextAreaField,
  ControlledNumberField,
  ControlledNumberAsStringField,
  ControlledSelectField,
  ControlledSwitchField,
  ControlledCheckboxField,
} from './rhf';
export { focusFirstInvalidField } from './focusFirstInvalidField';
export { ActionButton, IconButton, ToneBadge, HelpTip } from './action-bits';
export { Button } from '../ui/button';
export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
export { FilePicker, ColorField, SuggestField } from './fields';
export { DateField, DateRangeField } from './date-fields';
export {
  ExportCsvButton,
  RefreshButton,
  type ExportCsvButtonProps,
  type RefreshButtonProps,
} from './actions';

/* ── 浮层 ── */
export { Drawer, DRAWER_WIDTH, type DrawerSize } from './Drawer';
export {
  ModalDialog,
  ConfirmDialog,
  RowMenu,
  MODAL_WIDTH,
  type ModalSize,
  type RowMenuItem,
} from './overlays';
export { BatchDeleteDialog } from './confirm-dialog';
export { FormDrawer } from './formDrawer';
export { Dialog, DialogContent, DialogTitle } from '../ui/dialog';
export { AdminDrawer, AdminModal } from './DetailDialog';

/* ── 拖拽排序 ── */
export { SortableList, SortableRow } from './SortableList';

/* ── 数据表格与占位 ── */
export { AdminDataTable, type AdminColumn, type AdminDataTableProps } from './table';
export {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from '../ui/card';
export {
  PageSkeleton,
  SkeletonPanel,
  SkeletonStats,
  SkeletonCards,
  SkeletonTabs,
  SkeletonBody,
  Skeleton,
} from './skeleton';
export { Skeleton as SkeletonBar } from '../ui/skeleton';

/* ── 共享业务块 ──
 * 顶栏告警铃铛 / 告警元数据 / 测试发信 / 角色工作台数据源 / 批量删除确认，
 * 由多个后台页面共用。放在本层而不是 `components/admin`：后者只保留
 * `adminNav`（菜单）与 `statusMeta`（状态映射）这类纯数据。
 */
export { AdminAlertBell } from './AlertBell';
export { ALERT_SEVERITY_META, alertTime, AlertRefreshButton } from './AlertCenter';
export { TestEmailPanel } from './TestEmailPanel';
export { AdminWorkbenchProvider, useAdminWorkbench } from './WorkbenchContext';
export {
  BatchDeleteUsersDialog,
  BATCH_DELETE_CONFIRM,
  BATCH_DELETE_LIMIT,
} from './BatchDeleteUsersDialog';
