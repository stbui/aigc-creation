/**
 * 后台页面组件层 —— 后台页面唯一取件入口。
 *
 * 策略：本目录持有后台专属复合组件（数据表格 / 表单字段 / 展示件 / 浮层 / 骨架），
 * 一律用 shadcn 原子件（`../ui/*`）与 TanStack Table 组合；barrel 显式列出导出，
 * 不做 `export *` 透传。
 *
 * 分组：
 *   - `../ui/`       —— shadcn 原子件，页面直接取件；
 *   - `./`           —— 本目录复合组件（StatusTag / SelectField / Notice 等）；
 *   - `admin-ui/hooks/` —— 列表 / 单资源 / URL 同步 / 未保存拦截等数据逻辑；
 *   - `admin-ui/lib/`   —— 格式化 / 密度 / 类名合并；
 *   - `admin-ui/providers/` —— toast、二次确认、tooltip 上下文；
 *   - `shell/`       —— 外壳与全局搜索。
 *
 * 页面接入：业务页面统一从 `~/admin-ui/components/admin` 取件，并用 `RadarPage`
 * 包裹内容区。唯一例外是外壳不可用时的 `AdminLoadError` / `AdminLoading` / `NoAdminAccess`。
 */
export { cn } from '../../lib/cn';

/* ── 数据逻辑 ── */
export {
  useAdminList,
  useAdminResource,
  useAdminUrlFilterSync,
  useAdminDetailParam,
} from '../../hooks/useAdminList';
export { useSelectionPrune } from '../../hooks/useSelection';
export { useAdminExport } from '../../hooks/useAdminExport';
export { useDiscardConfirm, useUnsavedGuard } from '../../hooks/useUnsavedGuard';
export { useDetailData } from './detail-data';
export { useSavedViewBar } from './saved-view-state';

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

/* ── shadcn 原子件转出 ── */
export { Alert, AlertTitle, AlertDescription } from '../ui/alert';
export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
} from '../ui/card';
export {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
  EmptyMedia,
} from '../ui/empty';
export { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
export { Badge } from '../ui/badge';
export { Button } from '../ui/button';
export { Separator } from '../ui/separator';
export { Spinner } from '../ui/spinner';
/** ui 的占位条原子件。本目录的 `Skeleton` 是「N 行」组合件，两者名字已占，这里按用途转出。 */
export { Skeleton as SkeletonBar } from '../ui/skeleton';
export { Toggle } from '../ui/toggle';
export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog';
export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
export {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
} from '../ui/field';
export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from '../ui/input-group';

/* ── 页面骨架与内容块 ── */
export {
  RadarPage,
  PageHeader,
  Panel,
  StatCard,
  StatCards,
  Segmented,
  type StatCardItem,
} from './blocks';
export { EmptyState, ListError, StaleError } from './states';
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
export { ActionButton, IconButton, ToneBadge, HelpTip } from './action-bits';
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
  Drawer as DrawerRoot,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '../ui/drawer';
export {
  ModalDialog,
  ConfirmDialog,
  RowMenu,
  MODAL_WIDTH,
  type ModalSize,
  type RowMenuItem,
} from './overlays';
export { ConfirmAlert } from './ConfirmAlert';
export { FormDrawer } from './formDrawer';
export { AdminDrawer, AdminModal } from './DetailDialog';
export { SavedViewBar } from './SavedViewBar';

/* ── 数据表格与占位 ── */
export { AdminDataTable, type AdminColumn, type AdminDataTableProps } from './table';
export {
  PageSkeleton,
  SkeletonPanel,
  SkeletonStats,
  SkeletonCards,
  SkeletonTabs,
  SkeletonBody,
  Skeleton,
} from './skeleton';
