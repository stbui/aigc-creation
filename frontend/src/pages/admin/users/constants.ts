import type {
  AdminUserMembershipFilter,
  AdminUserRole,
  AdminUserSegment,
  AdminUserStatus,
} from './types';

/**
 * 用户管理的角色、状态与登录原因映射。
 *
 * 角色 / 状态取值必须与后端白名单一致；登录原因是展示口径，未知值由界面
 * 原样显示，避免后端新增原因被静默吞成「其他」。
 */

export const ROLE_OPTIONS: Array<{ value: AdminUserRole; label: string }> = [
  { value: 'user', label: '用户' },
  { value: 'admin', label: '管理员' },
  { value: 'operator', label: '运营' },
  { value: 'finance', label: '财务' },
];

export const STATUS_OPTIONS: Array<{ value: AdminUserStatus; label: string }> = [
  { value: 'active', label: '正常' },
  { value: 'disabled', label: '已禁用' },
  { value: 'deleted', label: '已注销' },
];

export const SEGMENT_OPTIONS: Array<{ value: AdminUserSegment; label: string }> = [
  { value: 'never_login', label: '从未登录' },
  { value: 'inactive_30d', label: '30 天未登录' },
  { value: 'no_tasks', label: '无可见任务' },
];

export const MEMBERSHIP_OPTIONS: Array<{ value: AdminUserMembershipFilter; label: string }> = [
  { value: 'member', label: '生效中的会员' },
  { value: 'non_member', label: '非会员' },
];

export const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: '最新注册' },
  { value: 'createdAt:asc', label: '最早注册' },
  { value: 'lastLoginAt:desc', label: '最近登录' },
  { value: 'name:asc', label: '昵称 A-Z' },
  { value: 'name:desc', label: '昵称 Z-A' },
  { value: 'email:asc', label: '邮箱 A-Z' },
  { value: 'email:desc', label: '邮箱 Z-A' },
];

export const PAGE_SIZE_OPTIONS = [20, 50, 100].map((size) => ({
  value: String(size),
  label: String(size),
}));

/** 列表默认排序。后端默认与之一致，显式传参是为了让表头箭头与请求口径对得上。 */
export const DEFAULT_SORT = 'createdAt:desc';

/**
 * 批量启停单次上限，与后端 `BATCH_LIMIT` 一致。
 *
 * 批量删除的固定确认词与单次上限不在这里：它由 `admin-ui/components/admin/BatchDeleteUsersDialog`
 * 与积分账本页共用，写在那边避免两处口径分叉。
 */
export const BATCH_STATUS_LIMIT = 100;

/** 登录方式 / 失败原因 → 中文 */
export const LOGIN_REASON_LABEL: Record<string, string> = {
  password: '密码登录',
  sms: '短信登录',
  bad_credentials: '邮箱或密码错误',
  sms_code: '短信验证码错误',
  disabled: '账号已禁用',
  deleted: '账号已注销',
  temp_password_expired: '临时密码已过期',
};

/** 会员状态 → 展示文案与色调（会员信息区 / 历史列表共用）。 */
export const MEMBERSHIP_STATUS_META = {
  active: { label: '生效中', tone: 'success' },
  scheduled: { label: '待生效', tone: 'brand' },
  grace: { label: '宽限期', tone: 'warn' },
  cancelled: { label: '已取消续费', tone: 'warn' },
  expired: { label: '已过期', tone: 'muted' },
  refunded: { label: '已退款', tone: 'muted' },
} as const;

/** 订单状态 → 用户详情里的文案。色调用 StatusTag 的统一映射。 */
export const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: '待支付',
  paid: '已支付',
  cancelled: '已取消',
  refunded: '已退款',
  partial_refunded: '部分退款',
};

/** 生成任务模态 → 中文（用户详情的生成概览）。 */
export const MODALITY_LABEL: Record<string, string> = {
  image: '图像',
  video: '视频',
  text: '文本',
  audio: '音频',
};
