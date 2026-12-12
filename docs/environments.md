# 三环境体系（开发 / 测试 / 生产）

> 读哪一档 env、连哪个库、写哪个目录、用哪个前端构建模式、监听哪个端口，全部由 `NODE_ENV` 决定。

## 一句话

**一个 `NODE_ENV` 决定一切**：读哪一档 env 文件、连哪个库、写哪个目录、用哪个前端构建模式、监听哪个端口。

## 为什么需要它

在此之前，「三环境」只存在于 `env.validation.ts` 里一个 `NODE_ENV` 枚举值上。实际后果：

| 问题 | 过去的具体表现 |
|---|---|
| 数据库硬编码 | `prisma.config.ts` 与 `PrismaService` 都写死 `file:./dev.db`，测试往开发演示库里写脏数据，事后无法区分「测试污染」与「真实 bug」 |
| 上传目录硬编码 | `join(process.cwd(), 'uploads', ...)` 散落 6 处，测试删任务会连带删掉开发环境正在用的素材图 |
| 前端无 mode 分档 | `constants.ts` 硬回落到固定开发端口，换环境就得改代码 |
| 无生产构建 | `package.json` 只有 `build`，没有分环境命令 |
| 无启动门禁 | `JWT_SECRET` 未设置时生产能照常起来，内置开发密钥上线路 |

## 环境矩阵

| 项 | 开发 development | 测试 test | 生产 production |
|---|---|---|---|
| 后端 env 文件 | `backend/.env.development` | `backend/.env.test` | `backend/.env.production`（**不入库**，由 `.example` 复制） |
| 前端 env 文件 | `frontend/.env.development` | `frontend/.env.test` | `frontend/.env.production`（**不入库**） |
| 数据库 | PostgreSQL `postgresql://…@127.0.0.1:5432/huojue_dev` | PostgreSQL `postgresql://…@127.0.0.1:5432/huojue_test` | **PostgreSQL** `postgresql://…@postgres:5432/huojue_prod`（compose 服务名；三环境统一 PostgreSQL） |
| Redis（BullMQ） | `redis://redis:6379/0`（compose 服务名） | `redis://redis:6379/1`（**与开发分库**） | `redis://redis:6379/0`（compose 服务名） |
| 上传目录 | `./data/dev/uploads` | `./data/test/uploads` | `./data/prod/uploads`（宿主机，挂到容器 `/app/uploads`） |
| 备份目录 | `./data/dev/backups` | `./data/test/backups` | `./data/prod/backups` |
| 日志目录 | `./data/dev/logs` | `./data/test/logs` | `./data/prod/logs` |
| 后端端口 | 4100（compose 映射） | 4100（同开发） | `127.0.0.1:4100`（绑回环，服务器 Nginx 以 `api.431103.com` 反代） |
| 前端端口 | 5100（compose 映射） | 5100（同开发） | 不适用：本地构建后上传 OSS，由 `431103.com` 的 CDN 提供访问 |
| `HOST` | `0.0.0.0`（容器必须） | `0.0.0.0` | `0.0.0.0`（容器必须） |
| `JWT_SECRET` | 留空（用内置开发密钥） | 独立测试密钥 | **必填**，缺失则拒绝启动 |
| 登录会话有效期 | 系统配置 `system.jwtTtl`（默认 `7d`） | 同开发 | 通过后台「系统配置 → 登录会话有效期」设置 |
| 邮箱验证旁路 | 系统配置 `system.emailVerificationBypass`（默认 `false`） | 测试档可开启 | 生产强制关闭，仅测试环境生效 |
| `CORS_ORIGINS` | 留空走默认本机白名单 | 显式放行 5100 | **必填**线上域名 |
| 后台管理员预设 | `admin@admin.com / 123456789` | 同开发 | 不设默认密码，必须显式配置或用随机密码 |
| 界面角标 | 「开发」 | 「测试」 | 不显示 |
| 前端静态资源 | 本地 `/` | 本地 `/` | 本地 `build:prod` 生成 `frontend/dist`，上传 OSS；用户经 `431103.com` CDN 回源 OSS 访问，根路径 `/`（`VITE_STATIC_CDN_BASE`） |
| Docker profile | 默认 | `--profile test` | 见下方「生产后端（Docker，自托管）」 |

## 数据库连接池（`DB_POOL_*`）

| 变量 | 默认 | 含义 |
|---|---|---|
| `DB_POOL_MAX` | `20` | 单实例 pg 连接池上限 |
| `DB_POOL_CONNECTION_TIMEOUT_MS` | `10000` | 池耗尽时取连接的最长等待，超时快速失败 |
| `DB_STATEMENT_TIMEOUT_MS` | `0` | 单条语句超时；`0` = 不限制（pg 默认） |

三个档位共用同一套默认值，通常不必显式配置。注意上限是**按实例**计算的：
「`DB_POOL_MAX` × backend 副本数 + 迁移/脚本连接」必须小于 PostgreSQL 的
`max_connections`，否则扩容后表现为部分实例取连接超时，而不是启动报错。
默认值的事实源是 `backend/src/prisma/create-prisma-client.ts` 的常量，
`ENV_SPECS` 与四份 env 文件必须与它逐字一致。

## 支付通道（后台多通道配置）

支付通道不再由单一 `PAYMENT_PROVIDER` 切换。当前支持站点内沙箱、支付宝、微信支付、
PayPal、Stripe、易支付、ZPay。真实渠道凭据只在后台「支付配置 → 收款设置」中启用并保存版本化配置，
不再从环境变量导入；环境变量只剩 `PAYMENT_SECRET_KEY`（加密密钥）与 `PAYMENT_NOTIFY_BASE`
（回调基址兜底，经 `ConfigService` 读 `payment.notifyBase`）。

| 变量 | 开发 | 测试 | 生产 | 说明 |
|---|---|---|---|---|
| `PAYMENT_SECRET_KEY` | 空 | 空 | **必填** | base64 编码的 32 字节密钥，AES-256-GCM 加密渠道凭据。开发留空会在 `data/.payment-secret-key` 生成持久化密钥；生产留空会拒绝加解密 |
| `PAYMENT_NOTIFY_BASE` | 空 | 空 | 可选 | 回调基址兜底：渠道实例未填 `publicBaseUrl` 时用它拼回调地址；留空时这类实例发起支付返回 503 |
| 支付后台任务 | 系统配置 `system.paymentWorkerEnabled` | `true` | `true` | 仅测试/排障时可关闭 |
三条必须记住的规则（以及一条操作规则）：

1. **凭据或真实回调地址缺失返回 503，绝不静默降级为沙箱**。否则「生产漏配」会表现为「支付一直成功但一分钱没收到」。
2. **沙箱回调在生产环境拒收**（`SandboxPaymentProvider` 经 `common/runtime-env.ts` 判环境），防止伪造支付。
3. **多行 PEM 用字面 `\n` 写进 env**，`normalizePem()` 会还原。粘贴真实换行会让后续几行变成独立键值。
4. 后台渠道列表会给出风险提示：缺少必填凭据、缺少回调公网地址、生产启用沙箱等都会直接标红。

示例：

```text
支付渠道配置请在后台「支付配置 → 收款设置」中填写并保存。
不要把支付凭据或回调地址写入 `.env`。
```

### 回调地址与渠道后台配置

后端生成并传给渠道的回调地址格式固定。EasyPay / 支付宝 / 微信官方 / Stripe 使用**不含 `configId` 的规范地址**，服务端按订单历史 `Payment.providerConfigId` 反查下单时的配置版本并验签：

```text
https://域名/api/v1/payment/webhook/easypay
https://域名/api/v1/payment/webhook/alipay
https://域名/api/v1/payment/webhook/wxpay
https://域名/api/v1/payment/webhook/stripe
```

PayPal / ZPay 没有规范回调地址，当前不会被选路到；接入前必须先补 `/payment/webhook/{channel}` 路由与订单号解析。

- 规范地址无需随配置轮换而修改；历史订单按 Payment 引用的配置版本验签。多个历史配置同时验签通过时必须由渠道交易号唯一消歧，否则拒绝处理。
- 规范回调中 EasyPay 同时接受 GET 与 POST；支付宝 / 微信 / Stripe 使用 POST。
- Stripe Webhook 至少订阅：`payment_intent.succeeded`、`payment_intent.payment_failed`、`payment_intent.canceled`。`checkout.session.*` 仅用于兼容历史 Checkout Session 订单。
- PayPal 使用 Orders v2 `CAPTURE`：买家批准后订单只会到 `APPROVED`，结算页回跳或状态轮询会由服务端调用 capture 真正扣款；Webhook 至少订阅订单完成/作废与 capture 完成/失败事件，`PAYPAL_WEBHOOK_ID` 必须对应同一个 Webhook 配置。
- 易支付采用 `epay.jylt.cc` 的 `createOrder` / `getOrder` 协议：异步通知是 **GET**，回调签名覆盖 `orderId + param + type + price + reallyPrice + key`；查单已支持，文档未提供关单和退款 API。
- ZPay 下单走 `POST /mapi.php`（multipart form-data），必须由服务端注入用户真实 IP，`device` 按请求 UA 判定（pc / mobile / qq / wechat / alipay），`cid` 可选、配置后才进签名；查单走 `GET /api.php?act=order`，退款走 `POST /api.php?act=refund`。回调仅接受 `trade_status=TRADE_SUCCESS`，验签通过后用独立的 3 秒超时主动查单核对状态 / 金额 / 渠道订单号，全部一致才返回纯文本 `success`（整段应答仍在渠道要求的 5 秒窗口内）；查单超时或未确认应答 `fail` 让渠道重试，入账阶段再校验回调金额与本地订单是否一致，不一致落对账差异并停止重试。
- ZPay 下单响应按 `payurl` / `qrcode` / `img` 依次降级为跳转、扫码内容、二维码图片（`checkoutMode=qrcode-image`）；三者都没有则下单失败。
- ZPay 文档的 `/mapi.php` **不支持 `return_url`**，支付完成不会自动回跳结算页；结果以异步通知与状态轮询为准。`submit.php` 页面跳转接口未启用 —— 它拿不到下单即返回的 `trade_no`，会丢掉「按渠道单据号匹配支付尝试」的对账依据。
- ZPay 文档未提供关单接口，本地会明确返回不支持；退款按请求金额提交，但部分支付通道可能只支持全额退款，真实退款规则以商户后台和实际通道为准。
- PayPal 不支持关闭未授权 Checkout Order；Stripe 通过取消 PaymentIntent 关单，历史 Checkout Session 订单仍保留 expire 兼容路径。PayPal、Stripe、易支付与 ZPay 当前都**不参与自动渠道账单对账**。

支付宝 / 微信的签名与解密实现有离线交叉校验脚本：
`cd backend && npx ts-node -T scripts/verify-payment-signatures.ts`。Stripe HMAC、易支付 MD5 与 ZPay MD5
另有 `adapters/*.adapter.spec.ts` 离线单测。这些测试不能替代真实商户号的端到端实扣、
公网 HTTPS 回调和真实退款验收。

## 模型层（`MODEL_*`）

**渠道、渠道模型、成本档、能力绑定与用户分组都不在环境变量里** —— 它们在后台「渠道工作台 / 能力与模型 / 用户分组」
配置并落库。环境变量只管进程行为与密钥。定义在 `backend/src/config/env.validation.ts` 的 `ENV_SPECS`（`model.*` 段）。

| 变量 | 开发 | 测试 | 生产 | 说明 |
|---|---|---|---|---|
| `MODEL_SECRET_KEY` | 空 | 空 | **必填** | base64 编码的 32 字节密钥，AES-256-GCM 加密渠道凭证。留空时在 `data/.model-secret-key` 生成并持久化（换钥匙 = 全部凭证作废） |
| `MODEL_PLUGIN_DIR` / `MODEL_PLUGIN_INSTALL_DIR` | `plugins` / `plugins-installed` | 同开发 | 同开发 | 内置包（随代码入库、不可卸载）与后台上传包两个目录，分开扫描 |
| 服务商目录地址 | 系统配置 `system.modelProviderCatalogUrl` | 空 | 空 | 留空 = 后台目录为空态，不内置任何厂商条目 |
| `MODEL_ACTIVE_TASK_LIMIT` | `64` | `64` | 按实例配额调 | 本进程同时执行的任务数上限（1–64）；用户并发与渠道并发另由会员套餐与渠道配置限制 |
| `MODEL_HTTP_TIMEOUT_MS` / `MODEL_MEDIA_TIMEOUT_MS` | `120000` / `180000` | `30000` / `60000` | 按上游调 | 单次上游请求 / 产物下载超时 |
| `MODEL_SLOT_WAIT_MS` | `60000` | `60000` | `60000` | 渠道并发槽等槽上限；超时即切线（任务）或 `429`（中转），验收脚本会压到百毫秒级 |
| `MODEL_ALLOW_PRIVATE_UPSTREAMS` / `MODEL_ALLOWED_PRIVATE_UPSTREAM_HOSTS` | `false` / 空 | `false` / 空 | `false` / 按需 | SSRF 逃生开关，**自定义渠道不受其影响**（必须逐个点名主机） |
| `MODEL_PROXY_ENABLED` | `true` | `true` | 按需 | 中转总开关，`false` 时系统 / 自定义中转一律 503 |
| `MODEL_PROXY_*_{REQUEST,RESPONSE}_MB` / `_TIMEOUT_MS` | 32 / 64 / 600000 | 同开发 | 按需 | 系统与自定义中转各一组，调大前先确认反代 `client_max_body_size` |
| `MODEL_PROXY_CUSTOM_CONCURRENCY` | `2` | `2` | 按需 | 单用户自定义中转并发，`0` = 不限 |
| `MODEL_BILLING_SWEEP_ENABLED` | `true` | `true` | `true` | 账单兜底清扫：`reserved` 超时退款、`running` 超时转人工核对 |

三条必须记住：

1. **零配置 = 没有可用线路**：能力 `runtime.effective` 为 `unavailable`，提交被 `40005` 拦下，不会生成任何伪结果。
2. **冷却 / 并发槽 / 目录版本都是进程内存**，多实例部署时各台独立判定，上游配额按实例数放大。
3. 中转限流（`MODEL_PROXY_SYSTEM_RATE_LIMIT` / `MODEL_PROXY_CUSTOM_RATE_LIMIT`）由限流守卫在请求期读取，**不经过配置树**。

任务队列使用官方 `@nestjs/bullmq`。Redis 里只有可重建的
队列作业；任务状态、账单与 `nextPollAt` 仍以数据库为准。Redis 丢数据或进程在
“数据库提交后、入队前”崩溃时，启动对账会把仍为 `queued/running` 且队列中没有作业的
任务补投一次（队列不可达时对账本轮跳过，行为见
[`model-architecture.md`](model-architecture.md) §12）。

Redis 是否为启动前置条件随档位不同（`start.sh` 的 `ensure_redis`）：

- **development**：可选。不可达时后端仍能 bootstrap 并服务非队列接口（BullMQ 连接异步重试、队列命令有 5 秒截止），只是生成任务无法入队；`./start.sh` 只警告不中断。
- **test / production**：硬前置条件。不可达即启动失败；Redis 由 compose 的 `redis` 服务提供，应用容器内走服务名 `redis://redis:6379`。裸机直跑时需先 `redis-server --daemonize yes`。

需要在本机生成图片/视频时，无论哪档都必须先启动 Redis。

## 邮件 / 短信通道

同支付一样是「适配器 + 控制台兜底」：默认 `console` **不真实投递**，正文写入
`backend/logs/outbox/{email,sms}-*.log`，冒烟脚本据此校验验证码 / 重置链接。
邮件与短信通道、发件身份、签名和凭据统一在后台配置页面维护，保存后运行时即时读取。

| 变量 | 开发 | 测试 | 生产 | 说明 |
|---|---|---|---|---|
| 后台「短信通道」 | 本地记录 | 本地记录 | 按需 | 选择 `console` / `http` / `aliyun`，保存后即时生效 |

短信 `aliyun` 通道的专用配置（建议使用只授权 Dysms 的子账号）：

| 变量 | 说明 |
|---|---|
| 后台「短信通道」 | 阿里云 AccessKey、签名、模板号与地域均在页面维护；缺失时**告警并回落 console**（`delivers: false`），不阻止启动 |

邮件的阿里云 AccessKey、发信地址和地址类型请在后台「邮箱配置」页面填写。

**回退语义与支付相反**：支付通道凭据缺失一律 503、绝不降级沙箱；邮件/短信不是核心链路（忘记密码仍可走另一条通道或联系客服），因此 `aliyun` 缺凭据时**告警 + 回落 console**，由 `status()` 的 `delivers: false` 与 `/health` 的 channels 分项暴露「其实没在发」。`/admin/notifications` 页顶部的通道状态读同一份 `status()`。

**SMTP 使用成熟库处理连接协议**：TLS 分片、STARTTLS、认证与连接超时由 `nodemailer` 负责，不在业务代码中手写。阿里云 RPC 签名（HMAC-SHA1 + 排序 canonical query）另有离线复算脚本：`cd backend && npx ts-node -T scripts/verify-channel-signatures.ts`，但它**只验签名与请求形状，不代表已真实投递**。

**163 邮箱推荐配置**：登录 163 网页版，在“设置 → POP3/SMTP/IMAP”开启 SMTP 服务并生成客户端授权码；后台“邮箱配置 → 投递配置”选择“SMTP 邮箱”，服务器填 `smtp.163.com`，端口 `465`，开启 SSL/TLS 直连，账号填完整邮箱地址，密码填授权码。保存后先向自己的另一个邮箱发送测试邮件，再启用各业务用途。

**收件能力边界**：当前邮件通道用于向用户发送验证码、找回密码、支付成功、工单回复和活动通知，不轮询 IMAP/POP3 收件箱。163 的 IMAP 配置不影响站内发信；若未来需要把用户回信写入工单，应新增独立的收件同步与线程归并流程。

## 第三方登录（后台系统设置）

标准 OAuth2 / OIDC 登录。内置 `google` / `github` / `feishu` / `wechat`，另有 `generic` 可接任意合规 provider（`backend/src/auth/oauth/oauth.providers.ts`）。

OAuth 配置不再使用环境变量，统一在后台「系统设置 → 第三方登录」维护。Client Secret 等敏感字段使用系统设置的加密存储，读取接口只返回配置状态与脱敏提示；保存后运行时自动读取，免重启。

后台第三方登录页提供 GitHub、飞书、微信的快速预设；预设只填充名称、协议和官方端点，默认关闭，不覆盖已有凭据与回调地址。每个 provider 都有独立的启用开关、Client ID、Client Secret、回调地址和 scopes；`generic` 额外配置 provider 名称及 authorization/token/userinfo 三个端点。只有页面开关开启且必填配置完整的 provider 才会出现在登录页。

只有 provider 明确确权（`emailVerified`）的邮箱才会自动绑定同邮箱的既有账号；`accessToken` 不进回调 URL，只下发 60 秒票据由前端 `POST /auth/oauth/complete` 换取。详见 `docs/design/web/login-design.md` §3。

## 安全与合规（签名 / 限流 / 追踪）

| 变量 | 开发 | 测试 | 生产 | 说明 |
|---|---|---|---|---|
| `ASSET_SIGNING_SECRET` | 空（`/uploads/*` 公开） | 空 | **必填**（≥ 32 字符） | HMAC-SHA256 签名密钥。生产档：为空只 WARN（提醒素材公开），**长度不足直接拒绝启动** |
| 接口限流 | 系统配置 `system.rateLimitEnabled` | `true` | **必须 `true`** | 关闭时启动打 WARN。仅本地压测可关 |
| 信任反向代理 | 系统配置 `system.rateLimitTrustProxy`（默认 `false`） | `false` | **线上必填 `true`**（backend 位于服务器 Nginx / frontend Nginx 之后） | 是否信任 `X-Forwarded-For`；不开则按 IP 限流把全部请求算成反代机一个 IP。compose 里残留的 `RATE_LIMIT_TRUST_PROXY` 环境变量已不被代码读取 |
| `RATE_LIMIT_AUTH_PER_MIN` | `10` | `200` | `10` | 登录/注册/短信登录配额（请求期读取，冒烟靠它放宽） |
| `RATE_LIMIT_RESET_TOKEN` | 空 | `test-reset-token` | **留空** | 测试重置入口 `POST /test/rate-limit/reset` 的令牌。非 test 环境该路由**直接 404**，令牌留空则一律拒绝 |
| 异常告警 Webhook | 系统配置 `system.errorWebhookUrl` | 空 | 按需 | 留空只落本地日志 |

三条必须记住的规则：

1. **限流是单机内存计数**，多实例部署时每个实例各算各的。要做全局配额必须换 Redis（本轮不做）。
2. **签名只增字段不改语义**：`sourceUrl` 保持干净，另发 `signedUrl`；签名关闭时 `signedUrl` 为 `null`，前端 `assetSrc()` 自动回落。
3. **测试重置入口不是后门**：`NODE_ENV !== 'test'` 时返回 404（连路径都不承认），且需要令牌；它只清计数，断言仍打在同一个 guard 上。

```bash
# 生成签名密钥
openssl rand -base64 32
```

## 加载优先级

### 后端（`src/config/env-files.ts`）

```
development: .env.development.local > .env.development > .env.local > .env
test       : .env.test.local        > .env.test
production : .env.production.local  > .env.production
```

**外部环境变量（容器 / CI 注入）优先级最高**，文件只补空缺。

> ⚠ **test / production 刻意不回落 `.env` 与 `.env.local`**。
> 共享 `.env` 里的 `DATABASE_URL` 一旦被 test 继承连到开发库，
> 隔离就形同虚设 —— 而且这种错位没有任何报错，只表现为「测试跑挂了开发数据」。
> 宁可「文件缺失 → 启动失败并提示配置」，也不要「安静地连错库」。

### 前端（Vite 内建）

```
--mode development → .env.development.local > .env.development > .env
--mode test        → .env.test.local        > .env.test
--mode production  → .env.production.local  > .env.production
```

> ⚠ 两端规则**方向相反**：后端是「靠前优先」，Vite 是「靠后覆盖靠前」。
> 各自内部一致即可，跨端不要互相推断。

### 一个容易踩的坑

`CORS_ORIGINS=""`（空串）**不等于**未设置 —— 空串同样算「已存在」，
`loadEnvFiles` 会跳过覆盖，于是 `.env.test` 里的值静默失效。
`start.sh` 因此改用数组按需注入：只有真有值时才注入该变量。

## 常用命令

### 启动

容器化部署是当前主路径（见「Docker」章节与 `docker-deployment.md`）；
`start.sh` 保留用于**裸机直跑**（无 Docker 的开发调试、环境排查），
生产部署见「生产后端（Docker，自托管）」与 `docker-deployment.md` §3（正式模式只起 `postgres redis backend`，不要把占宿主机 80 的 frontend 容器带到 OSS/CDN 形态）。

```bash
./start.sh                    # 裸机开发（非容器）
./start.sh --env test         # 裸机测试（非容器）
./start.sh --env prod         # 裸机生产（不推荐；主路径用 compose）

# 开发与测试**不能**并行（端口相同）：起测试档会自动停掉开发档，反之亦然。
# 两档的隔离是库/上传目录/日志目录/密钥，不是端口。
./start.sh --env test          # 起测试档（会停掉正在跑的开发档）
./start.sh                     # 切回开发档（会停掉测试档）
```

### 建表与种子

```bash
cd backend
npm run db:migrate:dev        # 生成并应用迁移（开发库）
npm run db:migrate:test       # 应用未执行迁移（测试库）
npm run db:reset:test         # ★ 删库+删目录+重建+重灌种子（带安全门禁）
npm run seed:test             # 只灌测试库种子
npm run start:test            # NODE_ENV=test node dist/main.js
```

种子按需组合（`seed:all` = 开发账号 + 角色 + 后台管理员 + 商品 + 会员 + 营销 + 消息模板 + 模板目录）：

```bash
npm run seed                  # 开发账号（需 SEED_USER_EMAIL，未设置则什么都不建）
npm run seed:admin            # 后台管理员（dev/test 预设 admin@admin.com / 123456789；生产随机密码）
npm run seed:roles            # 后台角色与权限点
npm run seed:commerce         # 商品（积分包）
npm run seed:membership       # 会员套餐
npm run seed:marketing        # 优惠券 / 活动 / 邀请签到规则
npm run seed:messages         # 五条站内消息模板（只补缺失，不覆盖已改文案）
npm run seed:templates        # 模板目录（仅目录为空时导入 30 套，非空整体跳过）
```

`db:reset:test` 会逐项校验删除目标路径**必须含 `test` 字样**且**不得越出 `backend/`**，
否则拒绝执行 —— 没有这道门禁时一个手滑的 `NODE_ENV=production` 就能删掉生产库。

### 构建

```bash
cd frontend
npm run dev                # vite --mode development
npm run dev:test           # vite --mode test（5100）
npm run build:prod         # tsc --noEmit && vite build --mode production
npm run build:test         # 测试环境的静态产物
```

> ⚠ Vite 的 `--mode` 决定产物里烧进哪些配置，**不可逆**：同一份 `dist`
> 只能服务于构建时选定的那套环境。

### 验证环境配置本身

```bash
cd backend
npx ts-node -T scripts/probe-environments.ts
```

74 项断言，覆盖档位顺序、解析语义、生产门禁、告警队列副作用纪律、
以及「脚本侧与 Nest 侧给出同一套档位」。

## 生产启动门禁

以下两条会让 `validateEnv` **直接抛错拒绝启动**，不是告警：

1. `JWT_SECRET` 未设置 —— 内置开发密钥一旦上线路，任何人都能自签 token
2. `DATABASE_URL` 非 PostgreSQL 连接串 —— 三环境统一 PostgreSQL，门禁直接拒绝其它协议

启动日志会**回显生效的环境名、库路径、上传目录**（第一屏），
因为「以为在测、实际连着开发库」是这套体系最需要防的乌龙。

## Docker（应用容器化部署）

**所有服务直接用官方镜像（node / postgres / redis），把项目目录挂到容器 `/app`；没有自定义 Dockerfile。**
源码、依赖（node_modules）、dist 与数据都在宿主机，通过 bind mount 进入容器，镜像只提供运行时。
**Docker 构建是自托管备用模式**（`--profile build` 一次性服务把产物写回宿主机），宿主机不需装 Node。
前端本地开发跑 `vite dev server`（`/api` 走 vite proxy）；正式生产前端不运行 `vite preview`，而是在本地执行
`build:prod`，将 `frontend/dist` 上传到 OSS，用户访问 `431103.com` 时经过 CDN 回源 OSS。
API 独立使用 `https://api.431103.com`；Docker frontend Nginx 仅用于自托管备用模式（见 `docker-deployment.md` §3.5）。

### 本地（开发 + 测试）

```bash
docker compose -f dockers/docker-compose.dev.yml --profile build run --rm backend-build
docker compose -f dockers/docker-compose.dev.yml --profile build run --rm frontend-build
docker compose -f dockers/docker-compose.dev.yml up -d
# 测试档：docker compose -f dockers/docker-compose.dev.yml --profile test up -d
```

开发与测试共用 Redis，靠 0 / 1 号库隔离；PostgreSQL 由 compose 服务提供，开发与测试各连独立数据库。

### 生产后端（Docker，自托管）

```bash
cp backend/.env.production.example backend/.env.production   # 填凭据
printf 'POSTGRES_PASSWORD=%s\n' '<强密码>' > dockers/.env    # compose 插值用（按项目目录解析）
docker compose -f dockers/docker-compose.yml --profile build run --rm backend-build
# 正式模式只起底座 + backend：frontend 容器默认占宿主机 80，会与服务器 Nginx 抢端口
docker compose -f dockers/docker-compose.yml up -d postgres redis backend
```

生产 PostgreSQL / Redis 由 compose 服务提供（服务名 `postgres` / `redis`），
数据落宿主机 `./data/{postgres,redis-prod,prod}`。`migrate` 会先执行数据库迁移，成功后 backend
才会启动。服务器 Nginx 以 `api.431103.com` 终止 HTTPS，并反代到 Docker backend 的
`127.0.0.1:4100`；PostgreSQL / Redis 不对公网开放。正式前端不由该 compose 提供；前端发布使用本地构建和 OSS/CDN 链路。

正式前端发布：

```bash
npm --prefix frontend run build:prod
OSS_REGION=cn-guangzhou OSS_BUCKET=<前端静态桶> \
  OSS_ACCESS_KEY_ID=<RAM AccessKey ID> OSS_ACCESS_KEY_SECRET=<RAM Secret> \
  node scripts/publish-frontend-oss.mjs
```

发布后按需刷新 CDN 的 HTML / 路由缓存。`frontend/.env.production` 中的
`VITE_API_BASE` 应为 `https://api.431103.com`，`VITE_STATIC_CDN_BASE` 应为 `/`。

完整的部署、备份恢复、升级回滚与排障命令见
[`docker-deployment.md`](docker-deployment.md)。

## 相关文件

| 文件 | 职责 |
|---|---|
| `backend/src/config/env-files.ts` | 档位选择 + env 解析的唯一事实源（Nest 侧） |
| `backend/src/config/env.validation.ts` | `ENV_SPECS` 变量事实源 + 生产门禁 |
| `backend/src/config/config.module.ts` | 按 `NODE_ENV` 装配 `envFilePath` |
| `backend/src/common/runtime-env.ts` | 拿不到 DI 的调用点（支付适配器 / 纯函数校验）判定环境的唯一读取点 |
| `backend/scripts/db-url.js` | 脚本侧同款档位逻辑（seed/smoke 不经过 Nest） |
| `backend/.env.development` / `.env.test` / `.env.production.example` | 三档配置 |
| `frontend/.env.development` / `.env.test` / `.env.production.example` | 三档配置 |
| `backend/prisma.config.ts` | Prisma CLI 侧读同一份档位 |
| `start.sh` | `--env` 串起 NODE_ENV 与 Vite mode；裸机直跑时用 |
| `dockers/docker-compose.dev.yml` | 本地编排（官方 node 镜像挂目录；Redis + backend + frontend + migrate，含 `--profile build` / `test`） |
| `dockers/docker-compose.yml` | 生产编排（底座 + migrate + backend + frontend 备用 + seed）；正式前端走 OSS/CDN，不由该编排提供 |
| `docs/docker-deployment.md` | 容器部署、备份恢复与排障操作手册 |

## 排查清单

| 症状 | 先查 |
|---|---|
| 请求被 CORS 拦 | 启动日志的「CORS origins」行；确认 `CORS_ORIGINS` 没被空串覆盖 |
| 连错库 | 启动日志「运行环境 NODE_ENV=… · 数据库 …」 |
| 前端 404（刷新子页） | 正式 OSS/CDN 模式检查 CDN 错误回源是否返回 `index.html`；自托管 Docker 模式检查 frontend Nginx 的 SPA 回退 |
| 生产起不来 | 直接看 stderr 的 `[config] 环境变量校验失败` 清单 |
| 测试数据污染了开发库 | `NODE_ENV` 是否传到了每条 npm 子命令（`prisma.config.ts` 靠它选档位） |
