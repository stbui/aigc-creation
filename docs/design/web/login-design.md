# 登录与注册规格

表单只有一份实现（`AuthCard`），按宿主呈现两种形态：

- **弹窗**（主路径）：顶栏「登录 / 注册」唤起，440 宽单栏卡片。
- **独立页 `/login`**（深链接 / 兜底）：左右分屏、无顶部导航 —— 左边墨夜底品牌面（标识 + 「觉眼」图形 + 版权），右边白底表单。

| 项 | 值 |
| --- | --- |
| 卡片组件 | `frontend/src/components/AuthCard.tsx` |
| 弹窗宿主 | `frontend/src/components/LoginModal.tsx` |
| 独立页宿主 | `frontend/src/pages/LoginPage.tsx`（`/login`） |
| 第三方回调页 | `frontend/src/pages/OAuthCallbackPage.tsx`（`/auth/oauth/callback`） |
| 全局唤起 | `context/AuthContext.tsx` 的 `loginOpen` + `openLogin()` |
| 扫码面板 | `frontend/src/components/QrLoginPanel.tsx`（保留组件，当前登录卡不展示入口） |
| 样式 | `frontend/src/styles/auth.css` |

同一张表单两个宿主，不存在两套实现。

## 1. 结构

**弹窗**：440 宽单栏，卡片按内容收高（上下 padding 约 36 / 32），无固定 478 高度。

**独立页**：整屏分栏，宽高铺满视口（无外边距、无卡片圆角与阴影、`box-shadow: none`），左右约 52.5% / 47.5%。不渲染顶部导航，认证页不提供站内跳转。

```
.login-page-frame                       100vw × 100vh（min-height: 100vh）
├── .login-page-intro   左栏 1.05fr     墨夜底 --auth-ink + 品牌柔光 + 极淡点阵
│   └── 版权行 12px --auth-cream-dim    贴底
└── .login-split → .login-form-panel   右栏 0.95fr，白底
    └── .login-panel-inner             max-width 344
        ├── .login-panel-heading       单行标题：登录货觉AI账号 / 创建货觉AI账号
        ├── .login-tabs                登录 / 注册 两个页签
        └── .login-form               输入项 + 提交 + 忘记密码 + 第三方登录
```

左栏是**安静的底**，不承担品牌识别：不放 logo、品牌名、标语、卖点、步骤、案例图与活动，只有底色、柔光、点阵与版权行。版面职责是把视线交给右栏表单。

## 2. 关键规格

| 节点 | 值 |
| --- | --- |
| 认证页底色 | `.login-page`：`--page-bg` + 26px 点阵（`--text-strong` 6%）；`background-attachment: scroll`。同一套底色对 `/forgot-password`、`/reset-password`、OAuth 回调页通用 |
| 独立页左栏 | 底色 `--auth-ink`（#0c1c1a），padding `clamp(28px, 3.2vw, 48px)`；点阵 28px、`--auth-cream` 9%；左上偏 32%/30% 一层 `--brand` 34% 径向柔光（`.login-page-intro::before`），底部 28% 高 `--auth-ink` 渐变压底（`::after`） |
| 左栏版权 | 12px `--auth-cream-dim`，opacity 0.5，贴底 |
| 独立页表单栏 | 右栏 padding `clamp(36px, 4vw, 56px)`，`.login-panel-inner` 344 |
| 独立页标题 | 单行 26px / 700；登录态「登录货觉AI账号」、注册态「创建货觉AI账号」；不配 kicker 与副标题 |
| 弹窗卡片 | 440 宽单栏，radius 12，`--shadow-3`；`padding: 36px 40px 32px`，按内容收高 |
| tab | 登录 / 注册 两档等分，高 48，底边通栏 1px `--border`；激活 600 + 32×3 紫线 |
| 输入框 | 登录卡内输入组高 44（shadcn 默认 36 抬高一档），radius 8，边框 `--border`，focus 边框 `--brand` |
| 提交按钮 | 高 48（独立页）/ 50（找回页），`linear-gradient(90deg, --surface-brand-3, --brand)`，白字 14px / 600，radius 8 |
| 第三方登录区 | `.login-oauth`：表单下方 `margin-top 14`，竖排 `gap 8`；「或」分隔 12px；按钮 44 高、白底、`--border`，hover 转品牌紫 |
| 关闭按钮 | `.login-close`：弹窗内关闭弹窗；独立页不渲染（独立页无顶栏，离开走浏览器返回或登录成功后的跳转） |

## 3. 登录方式

两个 tab（登录 / 注册）与一组第三方按钮。第三方按钮不属于任何 tab，渲染在表单下方，切 tab 不消失。

| tab / 区域 | 实现 | 说明 |
| --- | --- | --- |
| 登录 | `POST /auth/login` | 邮箱 + 密码；附「忘记密码」入口到 `/forgot-password` |
| 注册 | `POST /auth/register` | 邮箱 + 密码 + 昵称；可选手机号（填了才出现验证码）；注册即登录 |
| 短信登录 | `POST /auth/sms/send` + `POST /auth/sms/login` | 接口保留；当前卡片不展示入口，验证码倒计时 60 秒与后端限流一致 |
| 扫码登录 | `QrLoginPanel` → `POST /auth/qr/create` + 轮询 `/auth/qr/status` | 组件保留；当前卡片不展示入口。桌面建码、手机确认、票据 120 秒一次性 |
| 第三方登录 | `GET /auth/oauth/providers` 列出可用项 → 浏览器跳 `/auth/oauth/:provider/authorize`；回调落到 `/auth/oauth/callback` 用短时票据换会话 | 内置 Google / GitHub / 飞书 / 微信，另有 generic 接任意标准 OAuth2 / OIDC。**按钮完全由后端返回的已启用列表决定**：留空即整块不渲染，前端不维护 provider 名单 |

第三方登录的实现约束：

- 后台系统设置中的 provider 开关打开且凭据、回调地址等必填项齐全才启用；缺任一项 `40402`，登录页自然看不到按钮。
- `state` 绑定 provider、10 分钟过期；回调校验失败 `40004`。
- 只有 provider 确权（`emailVerified`）的邮箱才自动绑定同邮箱的已有账号；账号非 `active` 时 `40302` 拒绝；否则新建本地账号（`passwordHash` 为空，不能走密码登录）。
- `accessToken` 不放进回调 URL：后端 302 回前端只带 60 秒票据，`OAuthCallbackPage` 用它换正式会话，失败给可读原因与「返回登录」。
- 回跳目标只接受站内绝对路径，`//evil.com` 这类开放重定向写法一律丢弃，回落到 `/workbench`。

注册态由「注册」页签切换，字段为昵称 + 邮箱 + 邮箱验证码 + 密码（+ 可选手机号与短信验证码），提交按钮文案「注册并登录」，`POST /auth/register` 直接返回 `accessToken`（注册即登录）。

**权益文案必须与后端一致**，不得出现未兑现的承诺：

- 注册**不发积分**，文案为「注册即可使用」；
- 签到基础每日 5 积分起；
- 邀请为邀请人 200 / 被邀请人 100，且被邀请人首次付费才触发；
- 生图按能力计费，抠图与去水印为 0。

左栏不引用任何第三方图片资源：底色为 `--auth-ink`，图形为内联 SVG，「觉眼」复用主标记几何。

## 4. 唤起与路由

| 触发 | 行为 |
| --- | --- |
| 顶栏「登录 / 注册」 | `openLogin()` 打开 `ui` 的 `Modal`（radix Dialog 壳）承载 `AuthCard`，遮罩 `rgba(24,32,51,.55)`，居中，`maskClosable` + `keyboard` 可关 |
| 未登录访问受限动作 | `lib/api.ts` 收到 401 且**本地无 token** → 广播 `auth:required`，开弹窗，文案「请先登录」 |
| 登录态失效 | 401 且**本地有 token** → 清凭证并广播登出，不弹窗 |
| `/login` 深链接 | 渲染独立页版本的同一张卡 |
| `/auth/oauth/callback` | 第三方回调落地页，不经过 `AppLayout`；带 `ticket` 换会话后跳回发起页，带 `error` 或票据无效时显示失败原因与「返回登录」 |

`401` 的两种语义**不能混**：本来没登录和登录态失效是两条路径，前者弹窗、后者登出。

弹窗打开后聚焦账号输入框（延迟约 60ms），避免浏览器默认聚焦激活 tab 时的蓝色 outline 与品牌紫冲突。

登录成功后弹窗自动关闭并留在原页面，页面随后自行刷新数据（`AuthContext` 的 `token` 变化会驱动依赖它的请求）。

## 5. 游客态的连带约束

- 路由对外公开，未登录可浏览壳内页面；需要身份的动作唤起弹窗。
- `Shell` 层的 `statsApi.overview` 必须带 `if (!token)` 守卫，登录后才发起；否则每个游客页面都会打出注定 401 的请求。
- 数据中心游客态渲染「登录后查看你的创作数据」+ 登录按钮，请求失败要有 `.catch`，不能让未处理的 rejection 冒到全局。

## 6. 移动端

≤900px：`.login-page-intro` 不渲染（左栏会把登录按钮推出首屏），`.login-page-frame` 退化为单栏并保持 100vh；表单栏 padding 36 / 24。≤480 表单栏 padding 28 / 20。无横向溢出。

## 7. 实现约束

1. 卡片只有 `AuthCard` 一处实现，两个宿主都渲染它；不要在 `/login` 另写一套表单。
2. 表单提交态、错误提示、倒计时都走 `ui` 的 `Form` / `useApp().message`，不自绘。
3. 不要在登录卡里硬编码任何账号密码，也不提供「填充演示账号」入口。

## 8. 验证

| 项 | 覆盖 |
| --- | --- |
| 弹窗唤起 | 顶栏按钮 → 弹窗、遮罩、ESC 关闭 |
| 登录链路 | 账号登录成功后弹窗关闭、顶栏出现算力胶囊与用户菜单 |
| 扫码链路 | `smoke-qr-login.js`：扫码≠授权、一次性兑换、过期、登录审计 |
| 短信链路 | `smoke-rate-limit.js`：1 条 / 分钟 |
| 第三方登录 | 无自动化用例：需要真实 provider 凭据与可公网访问的回调地址（见 `docs/testing.md` §5.3） |
| 游客态 | `free-creation-submit.spec.ts`：登录墙 + 游客不触发只读接口的 401 |
| 注册 | `smoke-auth.js`：昵称必填、注册即登录 |
