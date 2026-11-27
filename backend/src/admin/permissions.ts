/**
 * 权限点单一事实源。
 *
 * 为什么放这里而不是 admin/ 内: 守卫、装饰器、seed 脚本、前端展示都要用同一份清单,
 * 分散写必然漂移 (与 capability.registry.ts 同理)。
 *
 * 命名格式: `<模块>.<动作>` —— 见 docs/admin-detailed-design.md §0.3。
 * 取值在 SQLite 里以 JSON 数组字符串存AdminRole.permissions。
 */

/** 后台角色 code (对应 User.role) */
export const ADMIN_ROLE_CODES = ["admin", "operator", "finance"] as const;
export type AdminRoleCode = (typeof ADMIN_ROLE_CODES)[number];

/** 全部后台角色 (含 C 端 user) */
export const USER_ROLES = ["user", ...ADMIN_ROLE_CODES] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** 账号状态 (对应 User.status) */
export const USER_STATUSES = ["active", "disabled", "deleted"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

/** 是否后台角色 */
export function isAdminRole(role: string): role is AdminRoleCode {
  return (ADMIN_ROLE_CODES as readonly string[]).includes(role);
}

/**
 * 权限点全集。
 *
 * 一旦有权限点从清单移除, 已存在于 AdminRole.permissions 的旧值会成为"孤儿权限点":
 * 守卫比对不上即等同无权 (兜底默认拒), 因此不会造成越权, 但角色页会显示为
 * 无效项。AdminRoleService 在读取时会过滤掉未登记的权限点; 过滤结果只在
 * 内存生效, 不会自动回写库。
 */
export const PERMISSIONS = {
  //平台
  platformDashboard: "platform.dashboard",

  // 用户
  userRead: "user.read",
  userWrite: "user.write",
  userDisable: "user.disable",
  userDelete: "user.delete",
  userResetPassword: "user.reset_password",

  // 项目与素材
  projectRead: "project.read",
  projectWrite: "project.write",
  projectDelete: "project.delete",
  assetRead: "asset.read",
  assetHide: "asset.hide",
  assetDelete: "asset.delete",

  // 任务
  taskRead: "task.read",
  taskRetry: "task.retry",
  taskCancel: "task.cancel",
  taskDelete: "task.delete",

  // 商品
  productRead: "product.read",
  productWrite: "product.write",
  productPrice: "product.price",
  productPublish: "product.publish",
  /** 删除商品。只对没有历史订单的 SKU 开放, 有订单的请改为下架 */
  productDelete: "product.delete",

  // 订单与支付
  orderRead: "order.read",
  orderMarkPaid: "order.mark_paid",
  orderRefund: "order.refund",
  /** 删除从未产生支付、积分、会员等业务记录的待支付/已取消订单 */
  orderDelete: "order.delete",
  paymentRead: "payment.read",
  /** 渠道配置写入。高危权限，但不要求填写 reason */
  paymentWrite: "payment.write",
  /** 查单/关单。只推进渠道已发生的事实, 不能凭空造钱, 故非高危 */
  paymentOperate: "payment.operate",
  financeDashboard: "finance.dashboard",
  invoiceWrite: "invoice.write",
  /** 渠道对账导入与差异处置。只给财务: 处置会让「账对不上」从看板上消失 */
  financeReconcile: "finance.reconcile",

  // 积分
  creditRead: "credit.read",
  creditAdjust: "credit.adjust",

  // 合规与内容
  complianceRead: "compliance.read",
  complianceGate: "compliance.gate",
  complianceTakedown: "compliance.takedown",
  contentRead: "content.read",

  // 写真模板目录（C 端 /template 的内容维护）
  templateRead: "template.read",
  templateWrite: "template.write",

  // 提示词库（后台内容运营；C 端暂未接入）
  promptRead: "prompt.read",
  promptWrite: "prompt.write",

  // 能力与通道
  capabilityRead: "capability.read",
  capabilityWrite: "capability.write",
  /** 存储 / 通知 / 模型渠道的连通性探测：只探测，不写配置 */
  channelTest: "channel.test",

  // 调用记录是只读排障数据, 运营与财务也需要。
  // 旧的 `model.config_read` / `model.config_write` 随 P6 删除 ——
  // 模型配置已由 `channel.*` / `logical_model.*` / `user_group.*` / `plugin.*` 接管。
  modelCallRead: "model.call_read",

  // 渠道与模型（P1 起接管上面三个旧权限点的业务）
  // 凭证、价格档与连通性测试都随渠道模型 / 渠道记录的写权限一起授权：
  // 它们的入口就是同一条 `PATCH`，拆成独立权限点却不在任何路由上校验，
  // 只会让人以为「没授予 secret_write 就改不了凭证」——实际能改。
  channelRead: "channel.read",
  /** 渠道写权限；渠道删除保留业务确认但不要求原因 */
  channelWrite: "channel.write",
  channelModelRead: "channel.model_read",
  channelModelWrite: "channel.model_write",
  logicalModelRead: "logical_model.read",
  logicalModelWrite: "logical_model.write",
  userGroupRead: "user_group.read",
  userGroupWrite: "user_group.write",
  pluginRead: "plugin.read",
  pluginWrite: "plugin.write",
  billingOrderRead: "billing_order.read",
  billingOrderResolve: "billing_order.resolve",
  modelAnalyticsRead: "model.analytics_read",

  // 增长
  /** 只读查看券 / 活动 / 邀请与签到流水。财务可只读对账，不能改规则 */
  marketingRead: "marketing.read",
  marketingWrite: "marketing.write",
  messageWrite: "message.write",
  ticketHandle: "ticket.handle",

  // 工单
  ticketRead: "ticket.read",
  /** 物理删除工单及其回复流，不可恢复 */
  ticketDelete: "ticket.delete",

  // 系统
  settingRead: "setting.read",
  settingWrite: "setting.write",
  roleRead: "role.read",
  roleWrite: "role.write",

  // 数据工具
  dataExport: "data.export",
  dataSearch: "data.search",
  backupRead: "backup.read",
  backupRun: "backup.run",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS: Permission[] = Object.values(PERMISSIONS);

export function isKnownPermission(p: string): p is Permission {
  return (ALL_PERMISSIONS as string[]).includes(p);
}

/**
 * 权限点隐含关系（单向）。
 *
 * 新增 `marketing.read` 后，历史角色数据里只有 `marketing.write`。若不做隐含，
 * 升级瞬间运营会因为类级守卫从 write 改成 read 而失去营销页入口。
 * 写权限本身就包含读的能力，这里只做扩展，不反向推导。
 */
export const PERMISSION_IMPLIES: Record<string, readonly string[]> = {
  [PERMISSIONS.marketingWrite]: [PERMISSIONS.marketingRead],
};

/** 展开隐含权限并去重；读取与保存都走这一处，避免两端口径不一致 */
export function expandImpliedPermissions(list: string[]): string[] {
  const out = new Set(list);
  for (const permission of list) {
    for (const implied of PERMISSION_IMPLIES[permission] ?? []) out.add(implied);
  }
  return Array.from(out);
}

/**
 * 内置角色的默认权限。
 *
 * 矩阵依据 docs/admin-prd.md §2.2:
 *   财务可改钱、运营可删数据, 两者不可合并 —— 权限合并后无法区分职责。
 * 兜底默认拒: 未列出的权限点一律无权。
 */
export const ROLE_PERMISSIONS: Record<AdminRoleCode, Permission[]> = {
  admin: ALL_PERMISSIONS,

  operator: [
    PERMISSIONS.platformDashboard,
    PERMISSIONS.userRead,
    PERMISSIONS.projectRead,
    PERMISSIONS.projectWrite,
    PERMISSIONS.projectDelete,
    PERMISSIONS.assetRead,
    PERMISSIONS.assetHide,
    PERMISSIONS.assetDelete,
    PERMISSIONS.taskRead,
    PERMISSIONS.taskRetry,
    PERMISSIONS.taskCancel,
    PERMISSIONS.taskDelete,
    PERMISSIONS.complianceRead,
    PERMISSIONS.contentRead,
    PERMISSIONS.templateRead,
    PERMISSIONS.templateWrite,
    PERMISSIONS.promptRead,
    PERMISSIONS.promptWrite,
    PERMISSIONS.capabilityRead,
    PERMISSIONS.modelCallRead,
    PERMISSIONS.channelRead,
    PERMISSIONS.channelModelRead,
    PERMISSIONS.logicalModelRead,
    PERMISSIONS.userGroupRead,
    PERMISSIONS.pluginRead,
    PERMISSIONS.billingOrderRead,
    PERMISSIONS.modelAnalyticsRead,
    // 只读排障：允许发起连通性测试（只探测，不写配置、不改健康状态）
    PERMISSIONS.channelTest,
    PERMISSIONS.marketingRead,
    PERMISSIONS.marketingWrite,
    PERMISSIONS.messageWrite,
    PERMISSIONS.ticketRead,
    PERMISSIONS.ticketHandle,
    PERMISSIONS.ticketDelete,
    PERMISSIONS.settingRead,
    PERMISSIONS.roleRead,
    PERMISSIONS.dataExport,
    PERMISSIONS.dataSearch,
  ],

  finance: [
    PERMISSIONS.platformDashboard,
    PERMISSIONS.productRead,
    PERMISSIONS.productWrite,
    PERMISSIONS.productPublish,
    PERMISSIONS.productDelete,
    PERMISSIONS.orderRead,
    PERMISSIONS.orderMarkPaid,
    PERMISSIONS.orderRefund,
    PERMISSIONS.orderDelete,
    PERMISSIONS.paymentRead,
    // 财务可查单/关单(推进渠道事实), 但不能改收款通道配置
    PERMISSIONS.paymentOperate,
    PERMISSIONS.financeDashboard,
    PERMISSIONS.invoiceWrite,
    PERMISSIONS.financeReconcile,
    PERMISSIONS.creditRead,
    PERMISSIONS.creditAdjust,
    // 财务需要对账渠道成本与生成账单，但不配置线路
    PERMISSIONS.channelRead,
    PERMISSIONS.channelModelRead,
    PERMISSIONS.billingOrderRead,
    PERMISSIONS.billingOrderResolve,
    PERMISSIONS.modelAnalyticsRead,
    PERMISSIONS.marketingRead,
    PERMISSIONS.ticketRead,
    PERMISSIONS.ticketHandle,
    PERMISSIONS.roleRead,
    PERMISSIONS.dataExport,
    PERMISSIONS.dataSearch,
  ],
};

/**
 * 高风险权限点，供权限展示与风险分级使用。
 * 是否为请求体要求 `reason` 由各业务 DTO 决定：该列表本身不构成页面门槛，
 * 删除等动作只做业务影响确认，不额外要求填写原因。
 */
export const HIGH_RISK_PERMISSIONS: Permission[] = [
  PERMISSIONS.userDelete,
  PERMISSIONS.userResetPassword,
  PERMISSIONS.assetDelete,
  PERMISSIONS.projectDelete,
  PERMISSIONS.taskDelete,
  PERMISSIONS.ticketDelete,
  PERMISSIONS.productDelete,
  PERMISSIONS.orderRefund,
  PERMISSIONS.orderDelete,
  PERMISSIONS.creditAdjust,
  PERMISSIONS.complianceTakedown,
  PERMISSIONS.capabilityWrite,
  PERMISSIONS.paymentWrite,
  PERMISSIONS.channelWrite,
  PERMISSIONS.channelModelWrite,
  PERMISSIONS.logicalModelWrite,
  PERMISSIONS.userGroupWrite,
  PERMISSIONS.pluginWrite,
  PERMISSIONS.billingOrderResolve,
  PERMISSIONS.settingWrite,
  PERMISSIONS.roleWrite,
  PERMISSIONS.backupRun,
];

export function isHighRisk(permission: string): boolean {
  return (HIGH_RISK_PERMISSIONS as string[]).includes(permission);
}

/** 角色中文名 */
export const ROLE_LABELS: Record<string, string> = {
  user: "用户",
  admin: "管理员",
  operator: "运营",
  finance: "财务",
};

/** 账号状态中文名 */
export const USER_STATUS_LABELS: Record<string, string> = {
  active: "正常",
  disabled: "已禁用",
  deleted: "已注销",
};
