/**
 * 任务监控的常量与选项表。
 *
 * 状态值必须与后端 DTO 白名单一致。
 */

/** 状态筛选的可选值。与后端 DTO 白名单一致 */
export const STATUS_OPTIONS = [
  { value: 'queued', label: '排队中' },
  { value: 'running', label: '进行中' },
  { value: 'succeeded', label: '已完成' },
  { value: 'failed', label: '失败' },
  { value: 'cancelled', label: '已取消' },
];

/**
 * 任务监控取数的查询键根。
 *
 * 写操作后按此前缀整体失效：列表、详情与详情内的模型调用 / 生成账单一起
 * 重取，不用每个子区块各自记得刷新自己那一份。
 */
export const TASKS_QUERY_KEY = 'admin-tasks';

/** 列表已生效查询的参数形状；草稿输入不进这里，也不进缓存键。 */
export interface TaskListParams {
  page: number;
  pageSize: number;
  status?: string;
  capability?: string;
  email?: string;
  projectId?: string;
  errorCode?: string;
  from?: string;
  to?: string;
  sort?: string;
}
