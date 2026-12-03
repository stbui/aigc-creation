/**
 * prompts 的外部控件唯一入口（按 `docs/design/standards/frontend-module-conventions.md` §2）。
 *
 * 目录内文件一律从 `./components` 取，不直连 `~/admin-ui`。
 */

export type { TagTone } from '~/components/admin/statusMeta';

export {
  ActionButton,
  AdminDataTable,
  AdminPage,
  Button,
  ControlledNumberAsStringField,
  ControlledSelectField,
  ControlledSwitchField,
  ControlledTextAreaField,
  ControlledTextField,
  type AdminColumn,
  type AdminForm,
  type AppliedFilter,
  AppliedFilters,
  CheckboxField,
  ClearableField,
  ConfirmDialog,
  EmptyState,
  FilterActions,
  FilterBar,
  FormDrawer,
  FormField,
  ListError,
  ModalDialog,
  Notice,
  NumberField,
  Panel,
  RefreshButton,
  SegmentedGroup,
  SelectField,
  SkeletonBody,
  Spinner,
  StaleError,
  StatusTag,
  SwitchField,
  TextAreaField,
  TextField,
  ToneBadge,
} from '~/admin-ui/components/admin/internal';
