# 后台总体设计（全域 · RBAC · 信息架构）

后台管理端 `/admin` 的总体设计：域地图、角色权限、合规专项、数据模型分组、API 分组与统一规范。分域细节见另三份文档。

| 项 | 事实源 |
| --- | --- |
| 侧栏分组与页面清单 | `frontend/src/components/admin/adminNav.ts` 的 `ADMIN_MENU` |
| 权限点与内置角色 | `backend/src/admin/permissions.ts` |
| 高危动作清单 | 同上 `HIGH_RISK_PERMISSIONS` |
| 功能与页面细节 | `docs/admin-console-design.md` / `docs/admin-detailed-design.md` / `docs/design/admin/admin-ui-design.md` |
| 交易域 | `docs/payment-detailed-design.md` · `docs/database.md` §7 |
| 后台需求 | `docs/admin-prd.md` |

---

## 1. 域名地图

| 域 | 模块 | 界面 |
| --- | --- | --- |
| 总览 | 平台概览 / 告警中心 | `/admin` · `/admin/alerts` |
| 运营与内容 | 用户 / 工单 / 素材 / 站内消息 / 写真模板 / 提示词管理 / AI 标识 | `/admin/users` · `/admin/tickets` · `/admin/assets` 等 7 页 |
| 模型与能力 | 模型商品 / 能力与模型 / 插件 / 用户分组 / 调用记录 / 任务监控 | `/admin/channels` · `/admin/capabilities` · `/admin/plugins` · `/admin/user-groups` · `/admin/model-calls` · `/admin/tasks` |
| 商品与交易 | 商品 / 会员套餐 / 订单 / 积分账本 / 优惠券 / 限时活动 / 邀请与签到 | `/admin/products` 等 7 页 |
| 资金与财务 | 收款设置 / 交易核对 / 异常处理 / 支付与退费 / 发票管理 / 生成账单 / 财务分析 | `/admin/payments` · `/admin/invoices` · `/admin/billing-orders` · `/admin/finance` |
| 系统 | 角色权限 / 系统设置 / 邮箱配置 / 存储配置 / 定时任务 | `/admin/roles` 等 5 页 |
| 数据与安全 | 数据备份 / 保留期清理 | `/admin/backups` · `/admin/retention` |

合计 36 个菜单入口、7 组。菜单项的 `permission` 字段决定可见性；单个权限点或权限数组（任一满足）均可作为菜单可见条件，外壳 `AdminBoardLayout` 只渲染当前角色有权限的项。

### 1.1 分组理由

分组不是按代码目录，而是按**使用频率 + 业务链路 + 误改代价**排序：

| 组 | 理由 |
| --- | --- |
| 运营与内容 | 用户、工单、素材是日常高频动作；站内消息、写真模板与 AI 标识影响面大，放在同组末尾，先高频后高影响 |
| 模型与能力 | 生成链路的生产关键配置，排障路径要求最短，组内按供应侧 → 能力 → 扩展 → 人群 → 排障（调用记录 → 任务监控）排列，不淹没在通用系统设置里 |
| 商品与交易 | 回答「卖什么、卖了多少」，聚合商品、会员、订单、积分与营销规则 |
| 资金与财务 | 承接钱进账之后的收款、核对、退款、开票与分析；收款与财务不再拆成两个相邻短组，减少扫视成本 |
| 数据与安全 | 只在出事时进，使用频率与日常运营不同，独立成组留在末尾避免误触 |

### 1.2 合规专项（AIGC 内容标识）

《人工智能生成合成内容标识办法》要求生成内容同时具备**显式标识**（用户可感知）与**隐式标识**（文件元数据）。实现见 `backend/src/common/aigc-label.ts`：

| 能力 | 实现 |
| --- | --- |
| 显式标识 | 产出图合成可配置角标（文案/字体/字号/配色/位置/缩放/不透明度），默认值在 `common/aigc-label.config.ts` 的 `AIGC_LABEL_DEFAULTS` |
| 隐式标识 | PNG 写 `tEXt` + `iTXt`（XMP）、JPEG 写 APP1 XMP，逐 chunk 重算 CRC32，声明 `DigitalSourceType=trainedAlgorithmicMedia` |
| 顺序约束 | 先合成角标再写元数据。反序会打乱偏移、损坏图片 |
| 失败策略 | 显式标识失败 → 任务 `failed/42203` 并退款（fail-closed，未标识产出不落库）；元数据写入失败 → 告警但仍落库（fail-open） |
| 关闭影响 | 后台可整体关闭可见角标，此时**隐式标识照常写入**且产出不重编码；若隐式写入也失败（webp/gif 等无写入路径的格式），仍按失败退款 |
| 样式存储 | `AigcLabelConfig` 单行（`id='default'`）：`specJson` 样式 + `pngBase64` 浏览器 Canvas 渲染的位图 + `specKey` 过期判定 |

中文字标必须预渲染成位图：Jimp 内置字体只有 ASCII，服务端不引入字体依赖，改样式时由浏览器 Canvas 以 2x 渲染 PNG 随 spec 原子提交。

`remove_watermark`（去除水印）能力存在被用于剥离他人图片 AIGC 标识的合规敞口，管控手段是后台「能力与模型」页：可整体下线（下线原因由页面统一生成并下发 C 端），下线后 C 端不可提交、任务在扣费前被拦截（`40005`）。当前 `compliance.*` 三个权限点（`compliance.read` / `compliance.gate` / `compliance.takedown`）为预留点，尚无端点消费；能力上下线实际走 `capability.write`。

---

## 2. RBAC

### 2.1 三个内置角色

| 角色 | code | 定位 | 权限点数 |
| --- | --- | --- | ---: |
| 平台管理员 | `admin` | 全部权限 | 70 |
| 运营 | `operator` | 用户/项目/素材/任务只读或受限写、营销、消息、工单、模型侧只读 | 36 |
| 财务 | `finance` | 商品/订单/退款/积分调整/发票/对账，模型成本与生成账单只读、账单可处置 | 27 |

**为什么必须拆**：财务能退款 = 能改钱，运营能删用户 = 能毁数据。两种权限绑在一个布尔位上，出了事无法区分是谁做的，责任边界也失去意义。

`operator` 的模型侧只有读权限（`channel.read` / `channel.model_read` / `logical_model.read` / `user_group.read` / `plugin.read` / `billing_order.read` / `model.analytics_read`）与调用记录 `model.call_read`；写渠道、渠道模型（含凭证与价格档）、能力绑定、分组与插件一律拒绝。`channel.test` 同时覆盖存储 / 通知探测与模型渠道连通性测试，只探测、不写配置；渠道模型本身的编辑仍受 `channel.model_write` 管控。`finance` 额外持有 `billing_order.resolve`，可对 `uncertain` 账单人工结算或退款。

### 2.2 权限点

70 个，命名格式 `<模块>.<动作>`，定义在 `backend/src/admin/permissions.ts` 的 `PERMISSIONS`，按角色存为 `AdminRole.permissions` 的 JSON 数组字符串。

| 模块 | 权限点 |
| --- | --- |
| 平台 | `platform.dashboard` |
| 用户 | `user.read` / `user.write` / `user.disable` / `user.delete` / `user.reset_password` |
| 项目与素材 | `project.read` / `project.write` / `project.delete` / `asset.read` / `asset.hide` / `asset.delete` |
| 任务 | `task.read` / `task.retry` / `task.cancel` / `task.delete` |
| 商品 | `product.read` / `product.write` / `product.price` / `product.publish` / `product.delete` |
| 订单与支付 | `order.read` / `order.mark_paid` / `order.refund` / `order.delete` / `payment.read` / `payment.write` / `payment.operate` / `finance.dashboard` / `invoice.write` / `finance.reconcile` |
| 积分 | `credit.read` / `credit.adjust` |
| 合规与内容 | `compliance.read` / `compliance.gate` / `compliance.takedown` / `content.read` |
| 写真模板 | `template.read` / `template.write` |
| 提示词库 | `prompt.read` / `prompt.write` |
| 能力 | `capability.read` / `capability.write` |
| 渠道与线路 | `channel.read` / `channel.write` / `channel.test` / `channel.model_read` / `channel.model_write` |
| 能力绑定与分组 | `logical_model.read` / `logical_model.write` / `user_group.read` / `user_group.write` |
| 插件 | `plugin.read` / `plugin.write` |
| 账单与台账 | `billing_order.read` / `billing_order.resolve` / `model.call_read` / `model.analytics_read` |
| 增长与服务 | `marketing.read` / `marketing.write` / `message.write` / `ticket.read` / `ticket.handle` / `ticket.delete` |
| 系统 | `setting.read` / `setting.write` / `role.read` / `role.write` |
| 数据工具 | `data.export` / `data.search` / `backup.read` / `backup.run` |

### 2.3 强制规则

| 规则 | 实现 |
| --- | --- |
| 兜底默认拒 | `PermissionGuard` 比对 `role.permissions`，未命中即 403 `40301`；后端是唯一安全边界，前端 `AdminContext.can()` 只用于隐藏按钮 |
| 孤儿权限点 | 权限点从清单移除后，角色里残留的值 `getPermissions()` 读取时过滤，比对不上即等同无权；过滤只在内存生效，不回写库（回写属管理动作，由角色页显式保存完成） |
| 防提权 | 只有 `admin` 能授予 `admin`，否则 403 `40301`；不能变更自己的角色，否则 400 `40001` |
| 最后一个 admin | 禁用与降级前统计 `status='active'` 的 admin 数，`≤1` 时返回 409 `40901` |
| 高危动作确认 | 退款、发票驳回、能力下架等确有业务语义的动作由 DTO 要求原因；前端只对业务操作做二次确认 |

高危权限点：`user.delete` / `user.reset_password` / `asset.delete` / `project.delete` / `task.delete` / `product.delete` / `order.refund` / `credit.adjust` / `compliance.takedown` / `capability.write` / `channel.write` / `channel.model_write` / `logical_model.write` / `user_group.write` / `plugin.write` / `billing_order.resolve` / `setting.write` / `role.write` / `backup.run`。

---

## 3. 服务与触达域

| 域 | 模块 | 关键约束 |
| --- | --- | --- |
| 工单 | C 端 `/tickets` + 后台工单中心 | 状态机只在 `tickets.service.ts` 的 `TRANSITIONS` 定义；越权一律 404；客服回复即受理并自动认领 |
| 站内消息 | `notifications`（`@Global()`） | `notify()` 永不抛异常；模板缺失回落内置文案；已接支付成功、任务失败退款、会员到期、工单回复四类事件 |

**与订单的边界**：工单是沟通与记录通道，退款等财务动作一律跳转到订单模块执行，避免两处都能改钱。

---

## 4. 数据模型分组

`backend/prisma/schema.prisma` 共 65 个模型：

| 域 | 模型 |
| --- | --- |
| 用户与权限 | `User` / `OAuthIdentity` / `OAuthChallenge` / `AdminRole` / `SystemSetting` |
| 创作 | `Project` / `Asset` / `GenerationTask` |
| 交易 | `Product` / `Order` / `OrderCancelEvent` / `OrderItem` / `Payment` / `Refund` |
| 权益 | `CreditAccount` / `CreditLot` / `CreditLedger` / `CreditLedgerEntry` / `CreditReservationItem` / `MembershipPlan` / `Membership` / `MembershipUsage` |
| 增长 | `Coupon` / `Campaign` / `InviteRelation` / `InviteRewardRule` / `CheckinRecord` / `CheckinRule` |
| 财务 | `Invoice` / `ReconciliationBatch` / `ReconciliationItem` / `PaymentProviderConfig` / `PaymentRoundRobinCursor` / `PaymentNotification` / `PaymentExceptionCase` / `PaymentAutoReconcileState` / `PaymentReconciliationRun` / `PaymentReconciliationItem` |
| 身份安全 | `AccountToken` / `LoginLog` / `LoginSession` |
| 内容与合规 | `Notification` / `MessageTemplate` / `AigcLabelConfig` |
| 服务 | `Ticket` / `TicketReply` |
| 模型层 | `ModelChannel` / `ChannelModel` / `ChannelModelPriceTier` / `CapabilityModelBinding` / `CapabilityPricing` / `RouteAttempt` / `UserGroup` / `UserGroupChannel` / `BillingOrder` / `ApiCallLog` / `CapabilityControl` |
| 运维 | `BackupRecord` / `CleanupLog` / `PluginPlatformState` / `UserPluginState` / `RouteCatalogVersion` |

SQLite provider 不支持 Prisma enum，`kind` / `status` / `type` 一律 String 存储，取值范围由 DTO 白名单强制约束。计费相关字段以**快照**为准（`GenerationTask.creditCost`、`OrderItem.priceCentsSnapshot`），不事后按当前价重算。

`CapabilityControl` 无行 = 能力启用（默认全开，不预置行）。`AigcLabelConfig` 单行 `id='default'`。`AdminRole` 三个内置角色不可删除，但权限点均可调整（含 `admin`），权限存 JSON 数组字符串。

---

## 5. API 分组

前缀 `/api/v1/admin/*`，统一 `JwtAuthGuard + AdminGuard + 权限点校验`；批量动作沿用各领域的动作权限，导出另行叠加 `data.export`。

| 组 | 控制器 |
| --- | --- |
| 身份与概览 `/admin`、`/admin/me`、`/admin/overview`、`/admin/permissions` | `admin.controller.ts` |
| 用户 `/admin/users*` | `users.controller.ts` |
| 项目与素材 `/admin/projects*`、`/admin/assets*` | `assets-admin.controller.ts` |
| 任务 `/admin/tasks*` | `tasks-admin.controller.ts` |
| 工单 `/admin/tickets*` | `tickets-admin.controller.ts` |
| 交易与积分 `/admin/products*`、`/admin/orders*`、`/admin/payments*`、`/admin/credits*`、`/admin/credit-prices*` | `commerce.controller.ts` |
| 营销 `/admin/coupons*`、`/admin/campaigns*`、`/admin/invites*`、`/admin/checkin*` | `marketing.controller.ts` |
| 消息 `/admin/notifications*` | `notifications.controller.ts` |
| 发票 `/admin/invoices*` | `invoices-admin.controller.ts` |
| 支付域 `/admin/payments*`（渠道 / 商品 / 订单 / 对账） | `admin/payments/payment-admin.controller.ts` |
| 渠道 `/admin/channels*`、`/admin/channel-models*` | `model/channels/channel.controller.ts` |
| 能力与模型 · 绑定与售价 `/admin/capabilities/:id/models*`、`/admin/capabilities/:id/pricing`、`/admin/capability-models*`、`/admin/channel-models/:id/*` | `model/catalog/capability-model.admin.controller.ts` |
| 用户分组 `/admin/user-groups*` | `model/user-groups/user-group.controller.ts` |
| 插件 `/admin/plugins*` | `model/plugins/plugin.controller.ts` |
| 调用记录 `/admin/api-logs*` | `model/billing/billing-admin.controller.ts`（`admin/api-logs`） |
| 生成账单 `/admin/billing-orders*` | `model/billing/billing-admin.controller.ts`（`admin/billing-orders`） |
| 财务分析 `/admin/analytics*` | `model/billing/analytics.controller.ts` |
| 能力与模型 · 能力接口 `/admin/capabilities*` | `capability.controller.ts` |
| 系统 `/admin/settings*`、`/admin/roles*`、`/admin/storage`、`/admin/scheduler*`、`/admin/backups*`、`/admin/retention*` | 对应 controller |
| 数据工具 `/admin/search`、批量、导出、导入 | `search.controller.ts` + 各列表 controller |

---

## 6. 统一设计规范

后台页面必须锁死下列规范，否则会重演「硬编码色值」式漂移。

| 层 | 规范 |
| --- | --- |
| 外壳 | 单一 `admin-ui/shell/AdminBoardLayout`（shadcn `Sidebar` 组合：全高侧栏 + 内容区顶栏 + 内容区）。**禁止**复用 `AppLayout` / `SideRail`（C 端语义） |
| 组件底座 | 业务页面**只从 `admin-ui/radar` 取件**（`AdminPage` / `PageHeader` / `FilterBar` / `StatCard` / `Panel` / `EmptyState` / `StatusTag` / 表单控件 / `AdminDataTable`），内容层使用 freebie-radar 中性令牌；外壳保留品牌紫。后台树内**不引 旧版 UI 库**，也不要把通用组件退回自绘 `div/button/input`。`.adm-*` 只剩外壳骨架三个类（`adm-layout` / `adm-content` / `adm-skip-link`），页面内不新增 |
| 侧栏 | 分组折叠菜单，图标 lucide 16px，选中态 `var(--brand)` + `var(--brand-bg)`；数据源 `adminNav.ts` |
| 列表页 | 页头（标题 + 主操作）→ 筛选条 → 批量条（可选）→ 表格 → 分页；`rowKey={row => row.id}`，默认行高 44px、分页 20 条 |
| 详情 | 一律浮层、不跳独立路由，便于保留筛选态；抽屉 520 / 640 / 760 / 1080，默认 640（`AdminDrawer` 默认 760）；并排区块 / 大图预览用弹窗 520 / 720 / 960 / 1200，默认 720（`AdminModal` 默认 960） |
| 危险操作 | `ConfirmDialog`（shadcn `AlertDialog` 阻塞式确认弹窗），写明影响条数；退款、发票驳回等确有业务依据要求的动作必须填原因，能力下架的下线提示由后台统一生成，普通管理写操作不要求填写原因 |
| 空态 / 加载 | 空态给真实说明；首次加载走同构骨架，无数据失败走 `ListError` + 重试，已有数据刷新失败走 `StaleError` |
| 颜色 | 外壳用 `tokens.css` / `admin.css`；业务内容只用 `radar-admin.css` 的 Radar 令牌，禁裸 hex |
| 数字 | 金额内部存分、展示 `¥` 两位小数；积分整数千分位 |
| 时间 | 北京时间；完整 `YYYY-MM-DD HH:mm:ss`，紧凑 `MM-DD HH:mm`，当日 `HH:mm` |
| 批量 | 勾选（上限 100）→ 批量条 → 确认 → toast 汇总成功 / 失败条数 → 刷新；翻页或改筛选清空选择 |
| 导出 | 统一 `common/csv.ts`（UTF-8 BOM + RFC4180 + 公式注入防护），CSV 不走 JSON 信封 |
| 响应式 | 后台最小宽度 1280，窄于则横向滚动，**不做移动端适配** |

---

## 7. 范围内明确不做

| 项 | 原因 |
| --- | --- |
| 多租户 / 企业席位 / 代理分销 | 单轨制：`User` 不加 `orgId`，`Product` 不加 `seats`。改为多租户要改全部查询，须在有真实付费数据后单独评估 |
| 邮件 / 短信真实投递的界面 | 通道实现由环境变量决定（`EMAIL_PROVIDER` / `SMS_PROVIDER`），后台只读展示生效实现，无写入端点 |
| 第三方内容安全 API 送审 | 未接入即如实显示「未接入」，不做假审核记录 |
| 支付渠道启停的前端入口 | 后台「支付充值 / 支付渠道」标签可启停适配器并维护版本化配置（密钥留空即沿用）；凭据本身仍不从页面回显 |
