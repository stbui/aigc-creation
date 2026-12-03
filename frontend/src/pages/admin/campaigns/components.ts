/**
 * 限时活动模块共享控件入口 —— 仅再导出外部共享件（按《后台模块拆分规范》§2）。
 */

export type { TagTone } from '~/components/admin/statusMeta';

export {
  ActionButton,
  CheckboxField,
  type AdminColumn,
  AdminDataTable,
  AdminPage,
  type AdminForm,
  type AppliedFilter,
  AppliedFilters,
  ClearableField,
  DateRangeField,
  ConfirmDialog,
  ControlledSelectField,
  ControlledSwitchField,
  ControlledTextAreaField,
  ControlledTextField,
  FilterActions,
  FilterBar,
  FormDrawer,
  FormField,
  ListError,
  Notice,
  Panel,
  RefreshButton,
  RowMenu,
  SelectField,
  SegmentedGroup,
  SkeletonBody,
  StaleError,
  StatusTag,
  SwitchField,
  TextAreaField,
  TextField,
  ToneBadge,
} from '~/admin-ui/components/admin/internal';
