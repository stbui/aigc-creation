# API 契约

> 接口清单按「谁在用」分组列出，实现以 controller 为准。本文件只记录跨模块约定：响应信封、错误码、鉴权时长与两类例外。

## 1. 统一响应信封

- 所有成功响应由 `ResponseInterceptor` 包成 `{ code: 0, data, message: '' }`；前端 `lib/api.ts` 的 `request()` 负责剥离。
- 异常走 `AllExceptionsFilter` + `AppError(code, message, httpStatus)`，信封同样携带 `requestId`（追踪口径见 `docs/observability.md` §3）。
- 全局 `ValidationPipe({ whitelist: true, transform: true })`，DTO 校验错误由 `main.ts` 的 `flattenValidationErrors` 压平成**单条中文消息**。
- **前端必须能拿到业务码**：HTTP 状态码只能分「400 参数错」与「409 冲突」，分不出是哪条规则（例如退款金额超上限 `40001` 与超出可配退款规则 `40905`/`40906`/`40907`）。前端 `ApiError` 因此带 `code` 字段（取响应体的 `code`，无则 `null`），页面据此给出可执行的下一步。信封里的 `code` 是错误分类的唯一事实源，**不要为了省事在文案里拼码**。

两类响应**不走信封**（前端对应走独立下载 / 直写通道）：

| 场景 | 原因 |
| --- | --- |
| CSV 导出 `GET /admin/*/export` | 返回文件流；前端 `downloadCsv()` 独立于 `request()` |
| 渠道回调 `/payment/webhook/*` | 用 `@Res()` 直写渠道要求的回执格式，不能套 `{ code, data }`；规范入口见下方支付路由说明 |

## 2. 跨模块错误码

其余错误码就近定义在各自 service；下表是**跨模块引用**的那部分。

| 码 | 含义 | 定义处 |
| --- | --- | --- |
| `40001` | 参数 / 校验错误（DTO 错误由此统一压平） | `main.ts` |
| `40002` | 积分不足；生成链路转成 402 语义 | `credits/credit.service.ts` |
| `40005` | 能力已下线，原因随响应下发 | `generate/generate.service.ts` |
| `40301` | 无权访问 / 无权执行（越权、批量动作权限） | 多处（支付、发票、批量处理器等） |
| `40302` | 账号不可用（禁用 / 注销；含第三方登录命中的非 `active` 账号） | `common/jwt-auth.guard.ts` / `auth/oauth/` |
| `40303` | 后台重置的临时密码尚未修改；仅放行 `GET /me` 与 `POST /me/password` | `common/jwt-auth.guard.ts` / `admin/admin.guard.ts` |
| `40304` | 临时密码已过期，需联系管理员重新重置 | 同上 |
| `40905` / `40906` / `40907` | 退款：超时间窗 / 超可退比例 / 积分已消耗且扣不回 | `orders/order.service.ts` |
| `40908` | 该订单有退款仍在渠道处理中（`Refund.status='processing'`），不接受新的退款 | 同上 |
| `40900` | 排序列表已变化：`expectedIds` 与库中不一致，整单拒绝，需重新加载后再保存 | `model/channels/channel.service.ts` |
| `41301` | **所有 multipart 上传端点**的文件超过单次上限（HTTP 413）。multer 在业务代码之前截断并删除临时分片，文件未入库、不计费；文案由全局过滤器统一改写，不透出 multer 内置英文。各端点上限不同，生效值由前端按 `GET /settings` 的 `upload.maxBytes` 提示 | `common/all-exceptions.filter.ts` |
| `42201` | 有线路但全部失败（任务失败，退款） | `model/tasks/task-lifecycle.service.ts` |
| `42202` / `42203` | 任务中断回收失败 / AIGC 显式角标失败（均退款） | 同上 |
| `42204` | 无可用线路：所有线路都明确未接单（含 DNS / 代理 / TCP 建连前网络失败），或存量 `route=local`（任务失败，退款，不交付任何产出） | `model/tasks/task-worker.service.ts` |
| `42205` | 带遮罩但所有线路都不支持遮罩重绘，**不忽略遮罩整图重绘**（任务失败，退款） | `model/tasks/task-admission.service.ts` / `task-worker.service.ts` |
| `42206` | 请求可能已到达上游，但建连后超时 / 中断 / 5xx / 解析失败导致结果不明，转人工核对：**不切线、不退款**，冻结保留。建连前 DNS / 代理 / TCP 失败不得使用此码 | `model/tasks/task-lifecycle.service.ts` |
| `42901` | 触发限流，附 `Retry-After` | `common/rate-limit.guard.ts` |
| `50301` / `50302` | 支付通道未配置（缺凭据，绝不回落沙箱）/ **渠道退款未完成**（HTTP 502；订单状态与积分不变，可用同一退款单重试） | `payments/payment.factory.ts` / `orders/order.service.ts` |

## 3. 主要接口

### 3.1 公开与 C 端主链路

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v1/capabilities` | 能力清单（公开免登录），前端全部渲染依据。`items[].creditCost` 是**当前身份**的按钮价：`CapabilityPricing`（缺行回落定义 `creditCost`）叠加用户分组倍率后向上取整到积分，命中限时免费为 0；带 `Authorization` 时按会员分组出价，因此前端缓存必须区分登录态。分组按模型 key 配置的覆盖倍率不在本接口口径内，精确价走 `POST /models/quote` |
| GET | `/api/v1/shoppable-carousel/templates` | AI 带货图文模板清单（公开免登录）：10 个业务分类 + 49 个模板（三拍文案 / 结构化提示词片段 / 静态缩略图路径）+ 张数区间 6–10 |
| GET | `/api/v1/template/templates` | 写真模板目录（公开免登录）：8 个一级分类（婚纱摄影 / 情侣写真 / 女生写真 / 男生写真 / 职业形象 / 亲子写真 / 宝宝写真 / 精英人生）→ 4 个二级分类（龙凤褂 / 花海婚纱 / 草坪操场 / 看台）→ 30 个模板（预览图路径 / 名称 / 标签）；**不下发提示词**（商业资产，生成时由服务端按 `templateId` 查回）；数据由后台「写真模板」页维护，后台 `catalog` 接口仍返回完整提示词 |
| POST | `/api/v1/auth/register` | 注册，**直接返回 `accessToken`**（注册即登录） |
| POST | `/api/v1/auth/login` | 登录，返回 `{ accessToken, user }` |
| POST/GET | `/api/v1/auth/qr/create`、`/auth/qr/status` | 扫码登录：桌面建码 / 轮询换 token（公开，`status` 首次兑换即作废） |
| GET | `/api/v1/auth/oauth/providers` | 已启用的第三方登录 provider 列表（公开；留空则登录页不渲染按钮） |
| GET | `/api/v1/auth/oauth/:provider/authorize`、`/auth/oauth/:provider/callback` | 第三方登录跳转与回调（公开；`state` 10 分钟过期，回调只下发 60 秒票据） |
| POST | `/api/v1/auth/oauth/complete` | 用短时票据换正式 `accessToken`（票据是 60 秒 JWT，服务端不存消费记录） |
| POST | `/api/v1/auth/qr/{scan,confirm}` | 手机端（需登录）标记已扫 / 确认授权；**扫码≠授权**，确认才绑定账号 |
| GET/POST | `/api/v1/projects` | 项目列表 / 创建 |
| POST | `/api/v1/assets/upload` | 上传素材（multipart：`file` + `projectId` 均必填；可选来源字段 `sourceSite`/`sourceTitle`/`sourcePageUrl`，仅扩展采集时带），返回含宽高 |
| GET | `/api/v1/assets` | 素材库列表（`kind`/`capability`/`limit`/`offset`） |
| PATCH | `/api/v1/assets/move` | 批量移动素材到另一项目（`{ ids: string[], projectId }`，≤100），返回 `{ moved, missing, projectId }`；只改素材分组，不动任务归属 |
| DELETE | `/api/v1/assets/:id` | 删除素材（生成图连带删除产出它的任务） |
| POST | `/api/v1/generate` | 创建生成任务，返回 `{ taskId, status, creditCost, batchId?, batchSize? }`，异步执行。`capability` 与 `modelKey` 必填（模型分组键来自 `/models?capability=`）；`status` 初值 `queued`，词表 `queued / running / succeeded / failed / cancelled`。能力声明了 `outputPlan` 时（当前为商品主图、商品详情图与 AI 带货图文）一次提交拆成 N 个任务：每张各建一条账单、各扣一份价（**按张计费**），返回的 `creditCost` 是本次合计；`taskId` 是父任务，其余任务 `parentTaskId` 指向它，`batchId` 标识整批；删除父任务会连带删除整批 |
| GET | `/api/v1/tasks/:id` | 轮询任务，`outputAsset.sourceUrl` 为结果图；`errorCode` 取 `42201`–`42206` |
| GET | `/api/v1/tasks` | 任务列表（含 `outputAsset`），**数组形状不变**；查询按页取，支持 `projectId` / `limit`（默认 50、上限 100）/ `offset`，上限与 `/tasks/page` 一致。需要 `total` 时走 `/tasks/page` |
| GET | `/api/v1/tasks/page` | 任务列表分页（`projectId` / `capability` / `excludeFailed` / `limit` / `offset`），返回 `{ items, total, limit, offset }`；`excludeFailed=1` 时列表与总数都排除失败任务。**必须注册在 `/tasks/:id` 之前**，否则 `page` 会被当成 id |
| DELETE | `/api/v1/tasks/:id` | 删除作品（连带产物与磁盘文件） |
| GET | `/api/v1/stats/overview` | 数据中心聚合（含按能力缩略图） |
| GET | `/api/v1/models?capability=` | 能力下的模型分组（匿名可读；带 token 时按会员分组过滤线路并折算价格，不暴露渠道字段）。同一 `modelGroupKey` 的多条渠道商品合并成一个选项 |
| POST | `/api/v1/models/available` | 按请求意图（`capability` 为产品能力 id，另带 `inputs` / `options`）筛选当前真能跑的分组 |
| POST | `/api/v1/models/quote` | 能力报价：`{ capability, modelKey?, inputs?, options? }` → `{ quote: { amountMicrocredits, billingMode, estimated, ... } }`；金额来自 `CapabilityPricing`，与建任务账单同源 |
| GET | `/api/v1/model-catalog` | 渠道模型目录（供应视角）：`models` 恒为空数组，模型在 `channels[].models` 内；渠道名恒为空串，不带凭证 |
| POST | `/api/v1/model-catalog/available` | 按请求意图筛选可用的渠道模型 |
| POST | `/api/v1/model-catalog/quote` | 渠道模型报价（`channelId` + `modelKey` + 意图），供「模型商品」预览价格 |
| GET | `/api/v1/channels/system` | 系统渠道连接信息（匿名可读）。**非管理员视角只给「有哪些渠道、怎么连」**：`name` / `userId` / `catalogProviderId` 固定空串（渠道名会泄漏供应商与中转站身份），`baseUrl` 改写为中转入口 `/api/v1/ai/system/{channelId}`，`apiKey` 恒为 `'system'`（服务端注入真实凭证），`concurrencyLimit` / `hasApiKey` / `hasSecretKey` 恒为 0 / false。**管理员**（实时查库判角色）额外拿到渠道真实名称与上游地址，但凭证任何情况都不下发 |
| GET | `/api/v1/credits/{balance,lots,ledger}` | 积分余额 / 批次 / 流水 |
| GET | `/api/v1/membership/plans`、`/me` | 会员套餐 / 我的会员 |
| POST | `/api/v1/membership/{subscribe,cancel}` | 订阅 / 取消自动续费（取消后 `status='cancelled'`，已付周期保留至 `expiresAt`，到期由调度任务失效；续费可重新激活并顺延） |
| GET | `/api/v1/products/:sku` | 商品详情（结算页用） |
| GET | `/api/v1/orders/:id`、POST `/cancel` | 订单详情 / 用户取消未支付订单（仅 `pending → cancelled`，幂等；已支付只能走退款） |
| POST | `/api/v1/payments/:orderId/intent` | 发起渠道支付。`providerId` 只接受 `alipay` / `wechat`，非法值返回 `40001`。响应包含跳转地址或二维码。 |
| POST | `/api/v1/orders/:id/pay` | 非生产环境的站内模拟支付接口，仅接受标记为 `sandbox` 的订单。 |
| GET/POST | `/api/v1/payment/webhook/easypay` | 易支付固定回调入口（公开，无信封）；按历史 Payment 反查配置版本，验签 + 金额核对 + 幂等 |
| POST | `/api/v1/payment/webhook/alipay` | 支付宝官方固定回调入口（公开，无信封）；按历史 Payment 反查配置版本 |
| POST | `/api/v1/payment/webhook/wxpay` | 微信支付固定回调入口（公开，无信封）；先用历史 APIv3 密钥解密，再按历史配置验签 |
| POST | `/api/v1/payment/webhook/stripe` | Stripe 固定回调入口（公开，无信封）；以 PaymentIntent 为主反查配置版本，历史 Checkout Session 仅兼容旧单 |
| GET | `/api/v1/payments/:orderId/status` | 支付状态轮询 |
| POST/GET | `/api/v1/invoices`、`/invoices/:id/file` | 申请开票 / 列表 / 取可打印 HTML。同一订单保留完整申请历史；同一时刻最多一张有效票（服务层校验 + 数据库唯一占用键兜底），只有 `rejected` 可重新申请，`red_flushed` 不可重提 |
| GET | `/api/v1/marketing/{popup,invites,checkin}` | 营销弹窗 / 邀请 / 签到 |
| GET | `/api/v1/marketing/campaigns` | 进行中的限时价 / 限时免活动（公开；只回真正更便宜且商品在售的） |
| POST | `/api/v1/prompt-tools/{polish,image-to-prompt}` | 提示词润色 / 图片转提示词 |
| POST/GET/DELETE | `/api/v1/mobile-upload/sessions*` | 手机上传会话 |
| GET/PATCH/DELETE | `/api/v1/me` | 账户资料 / 更正昵称 / 自助注销（密码 + 确认词） |
| POST | `/api/v1/me/{password,export}` | 改密（成功后旧 token 全失效）/ 个人信息导出 JSON |
| GET | `/api/v1/me/deletion-preview` | 注销影响面（项目 / 作品 / 素材 / 订单 / 消息） |
| GET/POST | `/api/v1/notifications`、`/notifications/:id/read`、`/read-all` | 我的站内消息 / 标记已读 |
| GET | `/api/v1/aigc-label` | 生效的可见角标参数（公开；前端视频播放器角标用） |
| GET | `/api/v1/settings` | 公开 C 端配置：返回 `upload` 域（`maxSizeMb` / `maxBytes` / `maxPixels` / `allowedTypes` / `allowedMimes` / `allowedLabels`）、`brand`（`name` / `logoUrl`）与 `timezone`（默认 `Asia/Shanghai`）；不携带支付、邮件等后台配置，后台管理端不消费品牌配置 |
| GET/POST | `/api/v1/tickets`、`/tickets/:id`、`/tickets/:id/replies`、`/tickets/:id/close` | 我的工单 / 详情 / 回复 / 关闭（越权 404） |
| GET | `/api/v1/health`、`/health/ready` | 健康分项（db/storage/channels）/ 就绪探针（未就绪 503），均免登录 |
| POST | `/api/v1/test/rate-limit/reset` | **仅测试档**（其他环境 404）+ `x-test-token`，清空限流计数 |
| GET | `/uploads/*` | 静态图片（Express 静态中间件，不受 `/api/v1` 前缀影响）；带 `?w=&h=` 时返回方形 JPEG 缩略图（本地存储按需生成并缓存，失败回落原文件） |

### 3.2 后台

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v1/admin/{me,overview,permissions}` | 后台身份 / 概览 / 权限点 |
| GET | `/api/v1/admin/alerts` | 告警中心：按当前角色权限聚合待处理工单 / 失败任务 / 对账差异 / 退款卡单 / 备份 / 发票（只要求后台身份） |
| GET | `/api/v1/admin/workbench` | 角色工作台：按当前角色权限返回可动作实体行；仅 `admin` 可用 `?view=operator\|finance` 预览，视图不放大范围 |
| GET/PATCH/POST/DELETE | `/api/v1/admin/users*`、`assets*`、`tasks*` | 用户 / 素材 / 任务管理。用户列表支持 `keyword`（邮箱/昵称/手机号/用户 ID）、`role`、`status`、`from`/`to`、`segment`（`never_login`/`inactive_30d`/`no_tasks`）、`membership`（`member`/`non_member`）；素材列表支持 `email`（用户邮箱）、`capability` 与 `from`/`to`，任务列表/导出同支持；`GET /admin/users/stats` 返回同口径全站统计；`GET /admin/users/:id` 返回账号、会员、积分（含累计获得/消耗）、消费（实付/退款/净消费/最近订单）与生成（状态分布/按能力/近 30 天趋势）聚合；`POST /admin/users/:id/logout-all` 强制下线（`user.disable`）；重置密码返回 `mustChangePassword` 与 24 小时 `expiresAt` |
| GET/PUT/POST/DELETE | `/api/v1/admin/{credit-prices,products,orders,payments,credits}*` | 交易与积分管理。商品删除（`DELETE /admin/products/:id`，`product.delete`）只允许没有历史订单的 SKU；已有订单返回 **409** 并提示改为下架（退款与积分回收要回查 SKU 原价与发放积分）。列表每项带 `orderCount` 供前端预检。订单列表支持 `productId` 筛选（只回买过该商品的订单，商品卡「N 单」深链用），与 `status` / `orderNo` / `email` / `channel` / `refundState` / 时间范围同口径。订单列表每项另带 `refundState`（`processing` / `failed` / `succeeded` / `null`）：退款状态挂在 `Refund` 上而非订单上，渠道异步退款时订单仍是 `paid`，此字段与 `refundState` 筛选**同源**（命中任意一笔退款单即显示最需要人管的那一个：处理中 > 失败 > 成功） |
| GET/POST/PATCH/DELETE | `/api/v1/admin/membership-plans*` | 会员套餐列表 / 新建 / 改价改权益 / 上下架 / 删除（`product.read` / `product.write`）。删除只允许非 `free` 且没有会员、没有订单的套餐；否则返回 **409** 并提示改为下架，下架不影响存量会员 |
| POST | `/api/v1/admin/orders/:id/refund` | 渠道退款（**先调渠道再改本地账**；渠道失败 `50302` 且订单/积分不变，在途退款 `40908`，`order.refund` 权限 + 必填原因） |
| POST | `/api/v1/admin/orders/:id/refunds/:refundId/confirm` | 异步退款最终人工核销：`{ outcome: 'succeeded' \| 'failed', providerRefundId?, reason }`。`succeeded` 原子回收积分并推进订单；`failed` 只关闭退款单，订单与积分不变；两者均要求原因，`order.refund` |
| GET/PUT/POST/DELETE | `/api/v1/admin/{coupons,campaigns,marketing-rules}*` | 营销管理。券列表支持 `status` / `type` / `code` / `name` / `from` / `to` 筛选（`keyword` 兼容券码或名称模糊查）；券/活动删除只允许没有关联订单的记录；已有订单返回 **409**，券提示改为停用、活动提示改为下线 |
| GET/POST | `/api/v1/admin/invoices*` | 发票列表 / 开具 / 驳回；`POST /:id/red-flush` 登记已开具发票冲红，请求体 `{ reason }`（必填）。读 / 写统一使用 `invoice.write`，冲红保留历史 |
| GET | `/api/v1/admin/payments/providers` | 支付适配器视图列表：启用状态、是否配置齐、缺哪几项、checkoutMode、关单分钟、配置版本、字段元数据、风险告警。**只回配置状态不回密钥明文**（`secretConfigured` 只给布尔），`payment.read` |
| POST | `/api/v1/admin/payments/providers/:providerId/instances` | 新建服务商实例；可选名称、凭据、关单分钟、实例限额、退款开关与支付方式子集，`payment.write` |
| PUT | `/api/v1/admin/payments/providers/:providerId/instances/:instanceId/config` | 保存指定实例的新版本配置；请求体 `{ enabled, closeAfterMinutes, values }`，保存不要求填写原因；密钥字段留空表示沿用旧值，身份类字段锁定不可改，`payment.write` |
| PATCH | `/api/v1/admin/payments/providers/:providerId/instances/order` | 按 `{ instanceIds }` 调整实例排序，`payment.write` |
| GET | `/api/v1/admin/system-performance` | 系统信息只读快照：宿主机（主机名 / 平台 / 内核 / 架构 / CPU 型号与核数 / 总内存 / 负载均值）、运行时（进程内存 / CPU 累计时间 / 事件循环延迟）、数据库元信息（引擎 / 版本 / 脱敏位置 / 库体积 / 表数量 / 迁移进度，不含凭据）、存储探活（30 秒缓存）、近 24 小时任务与上游调用 P95、线路冷却；`setting.read` |
| POST | `/api/v1/admin/settings/upload` | 上传设置图片（multipart 字段 `file`），返回 `{ value, previewUrl, width, height, sizeBytes }`；`setting.write` |
| GET/PATCH | `/api/v1/admin/settings` | 系统设置读写；第三方登录 provider 的开关、端点、回调地址与凭据在此配置，敏感字段只回配置状态与脱敏提示；`setting.read` / `setting.write` |
| GET | `/api/v1/admin/storage/status` | 返回 `local` / `s3` 的 `available`、`configured`、`active` 和脱敏配置，以及 `editable=true`。需要 `setting.read`。 |
| PUT | `/api/v1/admin/storage/config/:backend` | 保存 `local` / `s3` 配置（`{ values: Record<string,string> }`）。凭据加密落库并即时生效，密钥留空沿用旧值。需要 `setting.write`。 |
| POST | `/api/v1/admin/storage/probe` | 连通性测试（`?backend=` 可选），写 1 字节探针读回校验后删除；`channel.test` |
| POST | `/api/v1/admin/storage/active` | 切换默认后端（`?backend=local\|s3`），仅影响新上传；`setting.write` |
| GET/PUT | `/api/v1/admin/payments/settings` | 支付设置：`defaultCurrency` / `alipaySource` / `wechatSource`，字段均可选，PUT 只更新实际提交项；读 `payment.read` / 写 `payment.write` |
| GET | `/api/v1/admin/payments/orders` | 支付订单列表（服务端分页，默认 30）：筛选 `status` / `providerId` / `keyword` / `timeField` / `from` / `to` / `sort`，`payment.read` |
| GET | `/api/v1/admin/payments/orders/:id` | 订单详情（含最近 50 次支付尝试），`payment.read` |
| POST | `/api/v1/admin/payments/orders/:id/query` | 向渠道查单并同步状态（关单前必先查单），`payment.operate` |
| POST | `/api/v1/admin/payments/orders/:id/close` | 关闭未支付订单（**不等于退款**），已入账返回 `409`；`payment.operate` |
| GET | `/api/v1/admin/payments/orders/export.csv` | 支付订单导出（`payment.read` + `data.export`） |
| GET/POST | `/api/v1/admin/payments/reconciliations` | 对账运行列表 / 手动执行。列表筛 `providerId` / `providerInstanceId` / `status`（`running` / `completed` / `failed`）/ `from` / `to`；执行请求体 `{ providerId, providerInstanceId, billDate, retryFailed? }`，`finance.reconcile` |
| GET | `/api/v1/admin/payments/reconciliations/:id/items` | 对账差异明细（按 `result` 筛，默认 50 条/页），`payment.read` |
| POST | `/api/v1/admin/payments/reconciliations/import` | 渠道账单兜底导入（multipart `file` + `providerId` / `providerInstanceId` / `billDate`）；支持 CSV，支付宝另支持 ZIP 内的 CSV，`finance.reconcile` |
| GET | `/api/v1/admin/payments/reconciliations/export.csv`、`/:id/items/export.csv` | 对账汇总 / 明细导出（`payment.read` + `data.export`） |
| GET | `/api/v1/admin/payments/exceptions`、`/:id` | 支付异常单列表 / 详情；返回绑定的退款状态、`refundFailureKind`（`definitive` / `unknown` / `null`）与渠道退款单号，`payment.read` |
| POST | `/api/v1/admin/payments/exceptions/:id/retry-refund` | 重试自动原路退款。`unknown`（含历史无标记失败）必须复用原退款单号；`definitive` 才新建退款单号；调用前重新核对订单、成功支付流水、金额与币种，`finance.reconcile` |
| POST | `/api/v1/admin/payments/exceptions/:id/confirm-refund` | 人工核销自动退款，请求体 `{ outcome: 'succeeded' \| 'failed', providerRefundId?, reason }`。仅允许 `cancelled_but_paid` 异常单；只更新退款与异常单，不改订单状态、不回收/恢复积分，`finance.reconcile` |
| POST | `/api/v1/admin/payments/exceptions/:id/close` | 人工结案，请求体 `{ resolution }`；只关闭异常单，不改订单与积分，`finance.reconcile` |
| GET/POST/PATCH/DELETE | `/api/v1/admin/channels*`、`/admin/channel-models` | 渠道 / 渠道模型 / 价格档 / 复制 / 导入导出 / 连通性测试；渠道写入可带 `defaultModel`（类型 / 接入方式 / 计费与售价 / `enabled`，仅 `image` / `text`），新建商品与上游导入自动套用。写需 `channel.write` / `channel.model_write`，测试写 `ApiCallLog(billable=false)`。渠道与渠道模型删除（含单删、批量删除）保留业务确认，但不要求原因 |
| GET | `/api/v1/admin/channel-models?channelId=&includeDisabled=` | 跨渠道模型视图（一行 = 一条渠道模型，条目带 `channelName` / `channelEnabled`）。`includeDisabled=1` 含已停用线路 —— 后台「全部模型」视图要用；不传时只给启用线路（能力绑定的商品选择器用，停用线路进了下拉会让人以为选了就能用），`channel.model_read` |
| GET/PUT | `/api/v1/admin/channels/order`、`/api/v1/admin/channels/:id/models/order` | 渠道排序 / 渠道内模型排序。`GET` 返回当前顺序的 id 数组；`PUT` 请求体 `{ ids, expectedIds }` —— `expectedIds` 是**读取时看到的顺序**，与库中不一致说明期间有人改过，整单拒绝 **409**（`code 40900`，「排序列表已变化，请重新加载后再保存」），不做部分落库。权限 `channel.write` / `channel.model_write`， |
| GET | `/api/v1/admin/channels/protocols` | 可选协议目录（按 `capability` 过滤）；同时下发清单声明的 `baseUrl`、鉴权字段与配置字段，供渠道表单做服务商预设；`channel.model_read` |
| GET | `/api/v1/admin/channels/health` | 线路健康（一行 = 一条渠道模型：能力 / 启停 / 协议是否已注册 / 进程内冷却截止），`channel.read` |
| POST | `/api/v1/admin/channels/health/reset` | 解除本进程内全部线路冷却，返回 `{ cleared }`；只清内存不动数据库，多实例部署只影响处理本次请求的实例，`channel.write`， |
| GET | `/api/v1/admin/channel-models/health?channelId=` | 线路**历史表现**：一行 = 一条渠道模型，给 24h / 7d 两个窗口的成功率与 P95 耗时 + 最近 10 条终态样本，`channel.model_read`。与 `/admin/channels/health` 的分工：后者是「现在」（启停 / 协议 / 冷却），本端点是「过去」（成功率 / 耗时），值班时两个都要看。成功率 = `success` ÷ 终态次数（`pending` / `canceled` 不计入分母），**无终态样本时为 `null`**（不是 0 ——「没数据」与「全失败」要分得开）；P95 用最近邻法（不插值），样本被采样上限截断时 `sampled=true` |
| POST | `/api/v1/admin/channels/:id/models/import` | 导入勾选的上游商品。请求体 `{ models, config?, capabilitiesByModel? }`；`config`（类型 / 接入方式 / 计费与售价 / `enabled`）优先于供应商默认配置，两者都没有则只建骨架行；`capabilitiesByModel` 给出时导入后立即写入能力绑定。返回 `{ models, added, configured, bindings }`。配置应用失败的商品回落为骨架行，不阻断整次导入；`channel.model_write` |
| POST | `/api/v1/admin/channels/:id/models/batch-reprice` | 批量调价：只改**已启用规格的售价**，不动成本价 / 启停 / 上游键。请求体 `{ models: [{ modelId, priceVersion, priceTiers: [{ id, priceVersion, prices }] }] }`，单次 ≤ 100 个模型。`priceVersion` 是乐观并发令牌：任一模型或规格版本过期 → **整批拒绝**（40001，不部分落库）；`prices` 必须恰好是当前计费方式的全部售价字段（按次/按时长 → `unitPriceMicrocredits`；Token 非视频 → 输入/输出/缓存三项；Token 视频 → 仅输出），少一项或多夹一项都拒绝；规格缺成本价或售价未配置时拒绝。成功返回 `{ updated }`，`channel.model_write` |
| GET/PUT | `/api/v1/admin/capabilities/:id/models` | 能力候选池：读取绑定与兼容商品候选 / 整体替换绑定（`channelModelId`、`enabled`、`priority`、`weight`）；候选商品带真实 `priceConfigured`（成本档是否配置，缺失不阻断选路）；`logical_model.read` / `logical_model.write`（权限值沿用，语义为能力绑定） |
| POST | `/api/v1/admin/capabilities/:id/models/prune-invalid` | 清理单个能力下指向已删除 / 不存在商品的失效绑定，返回 `{ removed }`；只影响失效项，需 `logical_model.write` |
| POST | `/api/v1/admin/capability-models/prune-invalid` | 跨能力清理失效绑定（商品缺失 / 已删除，或能力定义已不存在），返回 `{ removed }`；需 `logical_model.write` |
| GET/PUT | `/api/v1/admin/capabilities/:id/pricing` | 能力售价：按次 / 按秒 / Token 与四项单价（微积分）；`product.price` |
| POST | `/api/v1/admin/capabilities/:id/simulate` | 能力选路模拟（只读）：返回分组、逐条线路的健康分层 / 有效优先级 / 匹配原因与最终选中线路。`selectedTier=true` 表示进入最终候选层（同层可多条），本次唯一命中线路看顶层 `selectedChannelModelId`；需 `logical_model.read` |
| GET | `/api/v1/admin/capability-models/consumption` | 商品被哪些能力消费（渠道台账影响面）；`logical_model.read` |
| GET | `/api/v1/admin/channel-models/:id/capabilities` | 商品兼容能力预览；`channel.model_read` |
| POST | `/api/v1/admin/channel-models/:id/publish` | 商品绑定到能力（幂等 upsert）；`logical_model.write` |
| GET/POST/PATCH/DELETE | `/api/v1/admin/user-groups*` | 用户分组（倍率 / 可见渠道 / 按模型覆盖）；`user_group.read` / `user_group.write`，`code` 创建后不可改 |
| GET/PATCH/POST/DELETE | `/api/v1/admin/plugins*`、`/plugins/:id/verify`、`/plugins/install` | 插件清单 / 启停（立即重注册协议）/ 契约校验 / 上传安装（multipart `file`，`origin='installed'`）/ 卸载（内置包 40001，仍被渠道模型引用 40909）；`plugin.read` / `plugin.write`。清单每项带 `availability: { available, reason }`：本环境不可用时 `reason` 是**人话**说明（停用 / 声明了本仓未内置的 `host:<engine>` 引擎 / 只贡献支付短信等非模型能力而本仓独立实现），不允许「插件列在那里但就是不工作」这种静默缺失 |
| GET/POST | `/api/v1/admin/provider-catalog`、`/refresh`、`/:id/{verify,install}` | 服务商目录（插件包上游清单）：未配置系统配置 `system.modelProviderCatalogUrl` 时返回空态与原因；安装走与上传安装同一套校验；`plugin.read` / `plugin.write` |
| GET | `/api/v1/admin/analytics/finance?from&to` | 财务汇总：实收 = 已结算 `actualAmountMicrocredits`，已退 = `refundedAmountMicrocredits`，净收入 = 实收 − 已退；预留 / 运行 / 待核对单列挂账**不计入实收**；区间默认 30 天、上限 366 天，`model.analytics_read`。**单位是积分**，与概览页的「订单收入（元）」（订单实付）不是同一笔账 |
| GET/POST | `/api/v1/admin/billing-orders*`、`/billing-orders/:id/resolve`、`/billing-orders/batch-resolve` | 生成账单列表 / 详情 / 人工核对（`settle` \| `refund`）。单条与批量请求均必须带 `reason`（≤ 500 字），批量同一次操作共享 `reviewBatchId`；`billing_order.read` / `billing_order.resolve`；列表支持 `?status=review`「待核对」队列口径与 `?userEmail=` 按用户邮箱筛（邮箱与 `userId` 同传时邮箱优先，查无此邮箱返回空集）；批量核对逐条独立处置并回显失败原因 |
| GET | `/api/v1/admin/api-logs` | 上游调用记录（`ApiCallLog`）：含 `billable=false` 的连通性测试；筛选状态 / 类型 / 来源 / 操作 / 渠道 / 模型 / 时间，附汇总统计，`model.call_read`（**不含**请求体 / 响应体） |
| GET | `/api/v1/admin/api-logs/:id` | 单条调用详情：列表字段 + `upstreamUrl` / `requestContentType` / `requestBody` / `responseBody`（明文报文，仅折叠内嵌媒体并截断超长内容），`model.call_read`；路由声明在 `export` 之后 |
| GET | `/api/v1/admin/api-logs/export` | 调用记录 CSV（与列表同筛选口径，上限 5000 行；**不含请求体 / 响应体**），`model.call_read + data.export` |
| GET/PUT | `/api/v1/admin/capabilities*` | 能力上下线；下架请求必须带原因（后台页面统一生成并下发 C 端），写需 `capability.write`（高危，下架需填写业务原因） |
| GET/PUT | `/api/v1/admin/aigc-label` | 读 / 改角标样式（`setting.read` / `setting.write`） |
| GET | `/api/v1/admin/tickets`、`/tickets/stats` | 工单列表 / 状态计数；列表支持状态 / 类型 / 优先级 / 归属 / 用户邮箱 / 提交日期范围 / 关键词 |
| GET/POST/PATCH/DELETE | `/api/v1/admin/tickets/:id`、`/tickets/:id/replies` | 工单详情与回复 / 改状态或指派（`ticket.handle`）；`DELETE` 仅允许 `closed` 工单，回复流级联清理、不动订单与积分（`ticket.delete`，高危）；回复可带 `visibility=internal`，内部备注不推送、不下发 C 端 |
| GET | `/api/v1/admin/tickets/assignees` | 可指派的启用后台账号（`ticket.handle`） |
| POST | `/api/v1/admin/tickets/:id/transfer` | 转交：内部备注 + 指派 + `processing`，不改订单 / 积分 / 退款（`ticket.handle`） |
| GET | `/api/v1/admin/search?q=` | 全局搜索五组各前 5 条（`data.search`，`q` < 2 返回空） |
| POST | `/api/v1/admin/{users,assets,tasks,orders}/batch` | 批量动作，逐条结果（≤ 100 条，使用各领域动作权限）。用户域 `action` 取 `disable` \| `enable` \| `delete`：`delete` 固定走软注销（清空作品与积分 + 匿名化，资金记录保留），**必须带 `confirm: "删除"`**，单次上限收紧到 20 条，权限点 `user.delete`；`disable` / `enable` 走 `user.disable` |
| GET | `/api/v1/admin/{assets,orders,payments,credits,tasks,invoices,coupons,campaigns}/export` | CSV 导出（BOM，领域读权限 + `data.export`；上限 5000 行，筛选口径与列表一致）。调用记录是 `/admin/api-logs/export`；工单不提供导出，沟通记录按需用列表与详情查阅 |
| POST | `/api/v1/admin/credits/import` | 积分 CSV 导入（multipart，按邮箱匹配，`credit.adjust`） |
| GET/POST | `/api/v1/admin/notifications/{broadcast,templates}` | 全站广播 / 消息模板（`message.write`）。广播请求可带 `sendEmail: true`，返回 `sent/users/emailSent/emailFailed/emailSkipped`；模板按 `code + channel` 独立维护 |
| POST | `/api/v1/admin/notifications/email/test` | 用当前运行时邮件配置发送测试邮件（`{ to }`，`message.write`），返回 `ok/provider/delivered/messageId/error`；`delivered=false` 表示仅落 console outbox 或配置失败 |
| GET/POST/PATCH/DELETE | `/api/v1/admin/templates/*` | 写真模板目录：`catalog` 读取；`categories` / `groups` / `items` 三层 CRUD；`upload` 上传预览图。读需 `template.read`，写需 `template.write` |
| GET/POST/PATCH/DELETE | `/api/v1/admin/prompts`、`/api/v1/admin/prompts/:id` | 提示词库 CRUD；标题可空、正文必填；列表支持 `keyword` / `category` / `modality` / `enabled` 筛选与分页，响应附带全量已有分类。读需 `prompt.read`，写需 `prompt.write` |
| POST | `/api/v1/admin/prompts/upload` | 提示词配图批量上传（multipart 字段 `files`，最多 9 张），返回稳定引用 `storage://<backend>/<key>` 与预览地址；`prompt.write`。配图亦可从素材库多选后提交 `images: [{ ref, assetId?, name? }]` |
| GET | `/api/v1/admin/notifications/channels` | 邮件 / 短信**实际生效实现**（`enabled` / `provider` / `delivers` / `configured` / `message`，不含凭据；`message.write`） |
| POST | `/api/v1/admin/notifications/sms/test` | 使用当前短信配置发送测试短信（`{ to }`；`message.write`） |
| GET/POST | `/api/v1/admin/{storage,scheduler,backups,roles,settings}*` | 系统管理 |

#### 任务全链路查询口径

`GET /api/v1/admin/tasks/:id`（`task.read`）在任务基础字段、输入素材、参数、产出和状态时间线之外，返回 `routeAttempts`：按 `routeRun ASC, attemptNumber ASC` 排序的线路派发快照，包含逻辑模型、线路、渠道模型、`status`、`dispatchState`、上游请求号、失败码 / 失败原因和起止时间。该数组是任务排障数据，不包含账单金额或上游请求 / 响应正文。

任务详情弹窗把分散在同一 `taskId` 下的数据组成集中排障页，但保留各自权限边界：

- `GET /admin/tasks/:id`：提交时间、任务状态、参数、线路尝试、产出，`task.read`。

任务列表与详情统一返回重试判定：`retryable`、`retryBlockCode`（`billing_uncertain` \| `result_uncertain` \| `no_model_snapshot` \| `not_failed` \| `null`）与 `retryBlockedReason`。账单 `uncertain` 或任务 `errorCode=42206` 时 `retryable=false`，后台重试接口直接返回 409（`40901`），正确出口是先核对账单，再由用户重新发起生成；前端不得对这类任务展示可点重试。

- `GET /admin/api-logs?taskId=`：模型调用摘要及全部调用深链，`model.call_read`；最近 20 条用于弹窗内定位，完整列表在 `/admin/model-calls?taskId=`。
- `GET /admin/billing-orders?taskId=`：积分预留、结算、退款与人工核对结果，`billing_order.read`；详情弹窗最多加载 100 条，完整列表在 `/admin/billing-orders?taskId=`。

资金终态以 `BillingOrder` 为准，不能仅凭 `RouteAttempt.dispatchState` 判断是否需要人工复核：`reviewable=true` 才进入待核对队列；`refunded` 且 `resolvedBy=system:preconnection-reconcile` 表示建连前网络失败已由系统自动退款，应显示“无需人工复核”。`refundReason=route_switch` 是换线内部重预留，不计入真实退款。

当前是**任务级追踪**，统一以 `taskId` 关联。若请求在创建 `GenerationTask` 之前就失败（前端、网关、鉴权等），库中没有 `taskId`，不会出现在该详情页；这类入口级排障需另接 `traceId` 与网关请求日志。

#### 交易与发票处置约束

- **账单人工核对只处理可核对项**：列表和详情返回同一口径的 `reviewable`（结算或退款任一可用即为真）；任务仍在执行、正在补交付的账单不得处置；已交付作品的账单只能 `settle`，不能 `refund`。`reason` 必填，批量操作每次共享同一个 `reviewBatchId`，但每条账单仍独立事务处置。
- **异步退款不能提前销账**：`processing` 退款单在人工确认前不改订单金额、状态和积分。确认失败只把退款单置为 `failed` 并保留渠道证据；确认成功与同步退款复用同一原子记账路径。
- **发票历史不可覆盖**：订单与发票是一对多；驳回后可重新申请，旧记录仍保留。已开具发票可登记 `red_flushed`，必须填写原因、记录操作人和时间，冲红后不能再次申请。

### 3.3 模型中转（代理）

中转接口**不走响应信封**：成功时原样透传上游状态码、内容类型（含 SSE 流）与 body；失败才用本仓信封 `{ code, message }` 写出（`writeProxyError`）。全部需登录（`JwtAuthGuard`）。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| 任意 | `/api/v1/ai/system/:channelId/*path` | 系统渠道中转：按渠道转发到上游，`*path` 至少一段。**仅 POST 计费**（`BillingOrder.taskId=''`，`reserved → running → settled / refunded / uncertain`）；GET 等只透传 |
| 任意 | `/api/v1/:channelId/*path` | 短路径中转：等价于 `/ai/system/:channelId/*path`，渠道 id 前置；命中保留前缀时 404 |
| 任意 | `/api/v1/ai/custom` | 用户自带上游中转：地址 / 格式 / key 全部由请求头给出，**不计费** |
| POST | `/api/v1/ai/models` | 自定义渠道模型列表。这是**普通业务接口**（DTO 校验 + 信封，body 上限 100KB），不是中转 |

自定义中转的请求头：

| 头 | 用途 |
| --- | --- |
| `x-canvas-upstream-url` | 上游 base URL（必填，严格 SSRF 校验） |
| `x-canvas-upstream-format` | `openai` / `gemini` / `claude` |
| `x-canvas-upstream-key` | 上游密钥，≤ 512 字节且禁 CRLF |
| `x-canvas-headers` | 额外头，base64 的 JSON `[{ name, value }]` |
| `x-canvas-scene` | 账单 / 调用记录的场景标识（缺省 `proxy`） |
| `x-idempotency-key` | 幂等键：同键复用同一张预留账单 |

请求处理顺序固定，**不要重排**：身份 → 分组渠道访问 → 限流 → body 上限 → 提取 `model` / 协议 → 协议授权 → SSRF → 剥离客户端 `key` / `api_key` / `access_token` / `token` → 渠道自定义头 → 并发槽 → （仅 POST）预留计费并置 `running` → 上游请求 → 状态码 / 调用日志 / 流式透传 → 结算 / `uncertain` / 退款。先预留再请求保证「上游已扣费」与「本地已挂账」不会出现空隙；反过来（先请求后计费）在流式响应下无法回滚。

| 状态 / 码 | 含义 |
| --- | --- |
| `503` / `50303` | `MODEL_PROXY_ENABLED=false`，或并发槽等待超时 |
| `404` / `40401` | 系统渠道不存在 / 已停用 |
| `403` / `40301` | 该渠道未授权该模型或协议；自定义中转 SSRF 校验拒绝 |
| `400` / `40001` | 缺 `model` / 协议非法 / 请求体超限（413）/ 上游密钥格式错误 |
| `401` / `40101` | 自定义中转 `x-canvas-upstream-key` 缺失或非法 |
| `429` / `42901` | 并发槽已满（系统渠道按渠道并发，自定义按用户 `MODEL_PROXY_CUSTOM_CONCURRENCY`） |
| `502` / `50201` | 上游不可达 / 响应读取失败 / 内容类型不支持 |

## 4. 鉴权与时长

JWT TTL 默认 7 天（后台「系统配置 → 登录会话有效期」可调整；本地 MVP 无 refresh，生产应恢复短 TTL + refresh）。

三类令牌的寿命各不相同，不要混用：

| 令牌 | 寿命 | 用途 |
| --- | --- | --- |
| 登录 JWT | 7 天（系统配置 `system.jwtTtl`） | 常规接口鉴权 |
| 第三方登录短时票据 | 60 秒 | 回调 → `POST /auth/oauth/complete` 换正式 JWT，不存消费记录 |
| 扫码登录票据 | 120 秒 | 桌面轮询换 JWT，库内只存 SHA-256，兑换一次性 |

## 5. 并行开发前的契约冻结清单

契约未冻结前，前后端不并行改实现。每个跨端任务先填一张卡片，后端、前端、测试按同一份字段、错误码与状态推进。

### 5.1 冻结卡片

| 项 | 必须写清 |
| --- | --- |
| 接口 | 方法 + 完整路径（含 `/api/v1`），以及是否注册在 `:id` 路由之前 |
| 鉴权 | 公开 / 登录 / 后台角色；权限点取自 `backend/src/admin/permissions.ts` |
| 请求 | DTO 字段名、类型、必填、默认值、上限、是否允许空字符串 |
| 成功 | `{ code: 0, data, message: '' }` 里 `data` 的完整形状；列表是否分页 |
| 错误 | 业务码、HTTP 状态、用户下一步；文案落点见 `docs/error-copy.md` |
| 分页 / 排序 | 参数名、默认值、上限、排序白名单、总数口径 |
| 幂等 / 并发 | 幂等键、重复提交、乐观锁（如 `expectedIds` / `priceVersion`）、锁等待 / 死锁退避 |
| 状态 | 枚举值、合法迁移、终态；任务 / 账单 / 工单 / 支付分别指向各自状态机 |
| 金额 / 时间 | 微积分 / 积分 / 元不可混用；金额精度、时区、时间格式 |
| 例外 | 是否 CSV、支付回调、中转等不走信封的接口 |
| 落点 | 后端 controller / service、前端 `api.ts` / 页面、测试层级（L2 / L3 / L4） |

### 5.2 必须先明确的边界

- 空结果：返回空列表、空对象还是 404；不要把「没有数据」和「资源不存在」混成一个状态。
- 权限：越权返回 403 还是 404；按现有域规则确认，不能前端隐藏按钮代替后端校验。
- 空值：`null`、空字符串、`0`、缺字段分别代表什么；金额为 0 与未配置必须能区分。
- 部分失败：批量动作、分批生成、回调重试时，整体成功还是逐条结果；失败项是否带原因。
- 结果不明：`42206` 禁止诱导重试；重试可能造成二次计费。
- 重复提交：同幂等键、同回调、同退款请求的返回必须稳定，不能每次生成新记录。
- 例外通道：CSV 导出、支付回调、模型中转不套信封；前端必须走独立下载 / 直写通道。
- 路由顺序：`/tasks/page` 这类静态段必须注册在 `/tasks/:id` 之前。

### 5.3 变更与交接

1. 先改本文件、`docs/error-copy.md` 与测试，再改实现；新增字段也先入卡片，不先写一端再对。
2. 代码与文档冲突时以代码为准，并在同一批改动里修正文档与测试。
3. 契约线冻结后，后端交卡片与实现，前端按卡片消费，测试按卡片写用例；集成线按「契约 → 数据 → 后端 → 前端 → 测试 → 文档 → 基础设施」合并。
4. 契约未定时，前端只写类型草稿与失败态，不写假成功数据；测试可以先写红用例，但不得按实现反推断言。

## 6. 相关文档

- 错误码背后的业务规则：`docs/payment-detailed-design.md`（退款 / 支付）、`docs/model-architecture.md`（`42204` / `42205`）
- 限流与日志脱敏：`docs/security.md` §8–§9；追踪与健康检查：`docs/observability.md` §3、§6；签名 URL 与 AIGC 标识：`docs/media-assets.md` §6、§9
- 后台接口的权限点与页面归属：`docs/admin-console-design.md`
