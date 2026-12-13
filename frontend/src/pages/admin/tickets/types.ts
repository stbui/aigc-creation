/**
 * tickets 的类型出口 —— 目录内文件的唯一类型来源。
 *
 * 外部类型在此统一 re-export，业务文件一律从 `./types` 取。
 */

export type {
  AdminTicketAssignee,
  AdminTicketDetail,
  AdminTicketListResult,
  AdminTicketRow,
  TicketPriority,
  TicketStats,
  TicketStatus,
  TicketType,
} from '../../../types/api';

/**
 * 筛选条草稿。所有条件均未提交，点「查询」或回车才写进查询条件。
 *
 * 下拉用 `undefined` 表示「未选」，文本 / 日期用空串 —— 与 `useList` 的
 * 已生效条件同形，应用保存视图时才能原样搬运而不必逐字段翻译。
 */
export interface TicketFilterDraft {
  status?: string;
  type?: string;
  priority?: string;
  assigneeId?: string;
  /** 用户邮箱：精确匹配，常从别处复制粘贴 */
  userEmail: string;
  /** `YYYY-MM-DD`；空串表示未选 */
  from: string;
  to: string;
}
