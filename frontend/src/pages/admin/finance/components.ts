/**
 * finance 的外部控件唯一入口（按 `docs/design/standards/frontend-module-conventions.md` §2）。
 *
 * 统一 re-export 本目录用到的 `~/admin-ui/components/admin` 控件与配套类型；目录内文件
 * 一律从 `./components` 取，不直连 `~/admin-ui`。
 */

export {
  ActionButton,
  AdminDataTable,
  AdminPage,
  FilterActions,
  FilterBar,
  Panel,
  RefreshButton,
  StatCards,
  TextField,
  type AdminColumn,
} from '~/admin-ui/components/admin/internal';
