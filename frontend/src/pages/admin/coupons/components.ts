/**
 * 优惠券模块共享控件入口 —— 仅再导出外部共享件（按《后台模块拆分规范》§2）。
 */

export type { TagTone } from '~/components/admin/statusMeta';

export {
  ActionButton,
  type AdminColumn,
  AdminDataTable,
  AdminPage,
  type AdminForm,
  type AppliedFilter,
  AppliedFilters,
  Button,
  ClearableField,
  ConfirmDialog,
  ControlledSelectField,
  ControlledTextField,
  EmptyState,
  FilterActions,
  FilterBar,
  FormDrawer,
  FormField,
  ListError,
  Meter,
  Panel,
  RefreshButton,
  RowMenu,
  SelectField,
  SkeletonBody,
  StaleError,
  StatusTag,
  TextField,
} from '~/admin-ui/components/admin/internal';
