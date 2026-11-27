/**
 * AdminRolesPage 的本地常量与类型。
 */

export const PERMISSION_LABELS: Record<string, string> = {
  "platform.dashboard": "查看平台概览",
  "user.read": "查看用户",
  "user.write": "变更用户角色",
  "user.disable": "禁用/启用账号",
  "user.delete": "删除用户",
  "user.reset_password": "重置用户密码",
  "project.read": "查看项目",
  "project.write": "新建/编辑项目",
  "project.delete": "删除项目",
  "asset.read": "查看素材",
  "asset.hide": "下架/恢复素材",
  "asset.delete": "删除素材",
  "task.read": "查看任务",
  "task.retry": "重试失败任务",
  "task.cancel": "终止运行中任务",
  "task.delete": "删除任务与产出",
  "product.read": "查看商品",
  "product.write": "编辑商品",
  "product.price": "调整消耗价",
  "product.publish": "商品上下架",
  "product.delete": "删除商品",
  "order.read": "查看订单",
  "order.mark_paid": "订单手工核销",
  "order.refund": "订单退款",
  "order.delete": "删除订单",
  "payment.read": "查看支付流水",
  "payment.write": "配置支付渠道",
  "payment.operate": "查单/关单",
  "finance.dashboard": "查看财务概览",
  "finance.reconcile": "渠道对账",
  "invoice.write": "开具发票",
  "credit.read": "查看积分",
  "credit.adjust": "人工增减积分",
  "compliance.read": "查看合规记录",
  "compliance.gate": "能力开放管控",
  "compliance.takedown": "内容下架处置",
  "content.read": "查看内容审核",
  "template.read": "查看写真模板",
  "template.write": "编辑写真模板",
  "prompt.read": "查看提示词库",
  "prompt.write": "编辑提示词库",
  "capability.read": "查看能力配置",
  "capability.write": "调整能力配置",
  "channel.test": "存储与渠道连通性测试",
  "model.call_read": "查看调用记录",
  // 新模型层（P1~P6）：渠道 → 前台模型 → 分组 → 插件 → 账单 → 分析
  "channel.read": "查看渠道",
  "channel.write": "编辑渠道",
  "channel.model_read": "查看渠道模型",
  "channel.model_write": "编辑渠道模型与价格档",
  "logical_model.read": "查看能力绑定",
  "logical_model.write": "编辑能力绑定",
  "user_group.read": "查看用户分组",
  "user_group.write": "编辑用户分组",
  "plugin.read": "查看插件",
  "plugin.write": "安装/卸载插件",
  "billing_order.read": "查看生成账单",
  "billing_order.resolve": "处置挂账单",
  "model.analytics_read": "查看模型财务分析",
  "marketing.read": "查看营销活动",
  "marketing.write": "管理营销活动",
  "message.write": "发送站内信与公告",
  "ticket.read": "查看工单",
  "ticket.handle": "处理工单",
  "ticket.delete": "删除工单",
  "setting.read": "查看系统设置",
  "setting.write": "修改系统设置",
  "role.read": "查看角色权限",
  "role.write": "调整角色权限",
  "data.export": "导出数据",
  "data.search": "全局搜索",
  "backup.read": "查看备份",
  "backup.run": "执行备份",
};

/**
 * 后端已登记、但暂无页面或接口消费的权限点（T-045）。
 *
 * 勾选这些键不会产生任何效果：仓库里没有任何页面或接口按它们判定。口径是
 * **保留定义、标注「未上线」、不删除** —— 权限存在 `AdminRole.permissions`
 * 里，已存在的旧授权需要管理员能在角色页取消；禁用勾选框会让旧授权无法清理。
 *
 * 不在名单里的 `data.search` 是真实在用的：全局搜索由
 * `backend/src/admin/search.controller.ts` 消费。
 */
export const PLANNED_PERMISSIONS = [
  'finance.dashboard',
  'product.publish',
  'compliance.read',
  'compliance.gate',
  'compliance.takedown',
  'content.read',
] as const;

/** `PLANNED_PERMISSIONS` 的集合形态，供渲染路径按 key 判定 */
export const PLANNED_PERMISSION_SET: ReadonlySet<string> = new Set(PLANNED_PERMISSIONS);

export const MODULE_LABELS: Record<string, string> = {
  platform: "平台",
  user: "用户",
  project: "项目",
  asset: "素材",
  task: "任务",
  product: "商品",
  order: "订单",
  payment: "支付",
  finance: "财务",
  invoice: "发票",
  credit: "积分",
  compliance: "合规",
  content: "内容",
  template: "写真模板",
  prompt: "提示词库",
  capability: "能力",
  channel: "渠道",
  logical_model: "能力绑定",
  user_group: "用户分组",
  plugin: "插件",
  billing_order: "生成账单",
  model: "模型",
  marketing: "营销",
  message: "消息",
  ticket: "工单",
  setting: "设置",
  role: "角色",
  data: "数据",
  backup: "备份",
};

export const ROLE_COL = "w-[112px]";
