/**
 * 调用记录的类型出口 —— 目录内文件的唯一类型来源。
 *
 * 外部类型（`types/model`）在此统一 re-export，业务文件一律从 `./types` 取；
 * 本目录派生的筛选形状与查询参数也定义于此。
 */

/* 外部类型统一转出 */
export type { ApiLogDetailView, ApiLogListResult, ApiLogView } from '../../../types/model';

/**
 * 筛选条上的 11 个条件值，同时充当「已生效条件 → 请求参数」的载体。
 *
 * 草稿态（输入框里正在编辑的值）与已生效态（`useList` 的 `params`）共用
 * 同一形状：下拉项与日期用空串 / `undefined` 表示「未选」，ID 类输入框用空串
 * 表示「未填」。两态同形，`applyFilters` 才能原样搬运而不必逐字段翻译。
 *
 * 必须是 `type` 而不是 `interface`：`useList` / `useAdminUrlFilterSync`
 * 的入参是 `Record<string, unknown>`，只有类型别名才会生成隐式索引签名，
 * `interface` 会因「缺少索引签名」被拒。
 *
 * 字段与后端 `/admin/api-logs` 的查询参数一一对应；请求侧的可缺省形状见下方
 * `ApiLogQueryParams`，取数函数在 `api.ts`。
 */
export type ModelCallFilterValues = {
  status?: string;
  requestKind?: string;
  source?: string;
  operation?: string;
  billable?: string;
  model: string;
  channelId: string;
  taskId: string;
  userEmail: string;
  from: string;
  to: string;
};

/**
 * 列表查询条件：筛选字段一律可缺省（`undefined` 与空串都表示不筛选），分页只对
 * 列表有效。字段与后端 `/admin/api-logs` 的查询参数一一对应。
 */
export type ApiLogQueryParams = Partial<ModelCallFilterValues> & {
  page?: number;
  pageSize?: number;
};
