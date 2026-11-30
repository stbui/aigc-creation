/**
 * 生成账单模块的共享控件入口 —— 仅再导出外部共享件（按《后台模块拆分规范》§2）。
 *
 * 目录内文件一律从 `./components` 取控件，不直连 `~/admin-ui/components/admin`；
 * 本模块自有板块视图（`FiltersView` / `ListView` / `ShowView` 等）仍由各文件直接
 * `./Xxx` 引用，不在此聚合，避免循环引用。
 */

export { STATUS_META } from '~/components/admin/statusMeta';

export {
  ActionButton,
  AdminDataTable,
  AdminPage,
  AppliedFilters,
  BatchBar,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ClearableField,
  ContextBanner,
  DateRangeField,
  Descriptions,
  DetailSection,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerRoot,
  DrawerTitle,
  FilterActions,
  FilterBar,
  Notice,
  RefreshButton,
  SavedViewBar,
  SelectField,
  SkeletonBody,
  StaleError,
  StatCards,
  StatusTag,
  TextAreaField,
  useDetailData,
  type AdminColumn,
  type AppliedFilter,
} from '~/admin-ui/components/admin';
