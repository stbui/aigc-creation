# open-ai-canvas 完整复刻 · 开发任务清单

状态：任务分解，未实施。最后更新 2026-12-03。

配套：[`open-ai-canvas-full-replication-plan.md`](open-ai-canvas-full-replication-plan.md)（范围、架构、数据模型、接口、协议算法、验收口径的唯一事实源）。本文只回答「谁在哪个文件里做什么、按什么顺序、怎么算完成」。

范围已锁定：**不含短剧 / 世界引擎 / Live2D / Previs / 时间线剪辑 / 团队空间 / MCP 市场**；画布全量，不做最小画布。

> **现状注记（2026-12-09）**：本文是当时的任务分解记录，表中条目描述的是**历史计划**，不代表当前编排
> （例如 M0 表里的 `backend/Dockerfile`、`frontend/nginx.conf.template` 均已不存在）。
> 现行部署形态：所有服务直接用官方镜像（node / postgres / redis），把项目目录挂到容器 `/app`，
> 没有自定义 Dockerfile；代码、依赖（node_modules）、产物（dist）与数据都在宿主机项目目录，
> 镜像只提供运行时。构建也由 Docker 里的 `--profile build` 一次性服务完成，产物写回宿主机。
> 前端本地跑 `vite dev server`；正式生产前端不跑 `vite preview`，而是本地 `build:prod` 后上传 OSS，
> 由 `431103.com` 的 CDN 回源提供，API 独立使用 `https://api.431103.com`。
> 现行事实源见 [`docker-deployment.md`](docker-deployment.md) 与 [`environments.md`](environments.md)。

---

## 0. 使用说明

- 每条任务有：编号、目标、**逐文件落点**、依赖、验收、风险、工作量。验收的闸口命令见 `docs/testing.md` §3，证据标准见 `AGENTS.md` §7。
- 车道：`X` 横切、`M` 画布、`E` 电商、`A` Agent。车道内按编号顺序；跨车道按「依赖」列调度。
- 工作量 `d`（人日）是排期输入，不是承诺。按各任务区间相加得单人总量（§8），不另乘系数。
- 文件级清单来自上游 2026-12-03 实测（`find` + `wc -l`），不是估计。上游文件路径一律相对 `open-ai-canvas/`。
- 只读上游、不写代码；本清单是交付物本身。

---

## 1. 范围守卫：排除清单（逐文件）

以下文件**不迁移**。CI 增加一条检查：本仓出现这些文件名（或从它们转写的同名模块）即失败。
清单由「真实 import 关系」核出来，不是按文件名猜——保留集里若还有文件依赖它们，依赖检查脚本会红。

**`web/src/lib/canvas`（52 个 `.ts/.tsx`）**

```text
previs/ 全目录 46 个：
previs-add-catalog, previs-animation-semantics, previs-array, previs-camera-moves,
previs-camera-techniques, previs-clay-materials, previs-diagnostics-recorder,
previs-diagnostics, previs-frame-bounds, previs-gesture-transaction, previs-grounding,
previs-layout-core, previs-layout, previs-mannequin, previs-modes, previs-motion-path,
previs-motion, previs-onboarding, previs-optics, previs-path-transfer, previs-path,
previs-placement, previs-preview, previs-prompt-compiler, previs-prop-catalog,
previs-prop-geometry, previs-prop-kit, previs-prop-library, previs-props-ancient-2,
previs-props-ancient, previs-props-base, previs-props-modern, previs-props-nature,
previs-recovery, previs-repro-fixture, previs-repro-runtime, previs-resources,
previs-save-wiring, previs-save, previs-scene, previs-session, previs-shortcuts,
previs-templates, previs-travel, previs-view-modes, previs-world
其余 6 个：
canvas-short-drama.ts, cinematic-video-tools.ts, drama-canvas-projection.ts,
drama-previs.ts, image-to-previs-agent.ts, live2d-core-adapter.ts
```

**`web/src/components/canvas`（36 个，含 css）**

```text
previs/ 全目录（31 个，含 4 个 css）：
canvas-previs-node-card.css, canvas-previs-node-panel, canvas-previs-onboarding,
canvas-previs-workbench.css, canvas-previs-workbench, previs-add-dialog,
previs-camera-move-section, previs-canvas-dock, previs-floating.css, previs-inspectors,
previs-mini-viewport, previs-monitor-window, previs-path-menu, previs-path-section,
previs-point-menu, previs-prop-library-panel, previs-prop-thumbnails, previs-prop-view,
previs-sequencer, previs-travel-section, previs-view-toolbar, previs-viewport-capture,
previs-viewport-dock, previs-viewport-rig, previs-viewport, previs-world-panel.css,
previs-world-panel, previs-world-toolbar, previs-world-view,
use-previs-actor-thumbnails, use-previs-save-coordinator
其余 5 个：
canvas-drama-adopt-modal.tsx, canvas-drama-sidebar.tsx,
canvas-short-drama-entry.tsx, canvas-short-drama-entry.css, live2d-avatar.tsx
```

**`web/src/pages/canvas`（3 个）**：`use-canvas-drama.ts`、`use-canvas-previs.ts`、`use-canvas-short-drama.ts`

**`backend/internal/app`（16 个）**

```text
cloud_agent_drama.go, cloud_agent_drama_create.go, cloud_agent_drama_edit.go,
cloud_agent_drama_page.go, cloud_agent_drama_studio.go, cloud_agent_drama_video.go,
cloud_agent_previs.go, cloud_agent_previs_array.go, cloud_agent_previs_camera.go,
cloud_agent_previs_camera_recipes.go, cloud_agent_previs_catalog.go,
cloud_agent_previs_mutation.go, cloud_agent_previs_params.go, cloud_agent_previs_path.go,
cloud_agent_previs_review.go, cloud_agent_previs_travel.go
```

**另有**：不迁移 `internal/model/canvas_extensions.go` 与 `repository/canvas_extensions.go`（上游死代码）；`script` 节点保留为通用分镜脚本，不接短剧域。

### 1.1 四个「名字像排除、实际保留」的边界（必须先拆，不能整个照搬，也不能整个丢弃）

| 上游文件 | 情况 | 处理 |
| --- | --- | --- |
| `lib/canvas/canvas-character-reference.ts`、`official-character-generation.ts` | **保留**。被 `canvas-resource-references` / `asset-picker-modal` / `canvas-node-generation` 依赖，是通用「角色一致性」能力 | 整文件搬 |
| `lib/canvas/canvas-short-drama.ts` | **要拆**。`createShortDramaPipeline` 被 `canvas-workflow-builder` / `canvas-storyboard-operations` 当通用三段式模板（画风卡 → 故事输入 → 分镜脚本）使用 | 拆出 `canvas-workflow-template.ts`（保留该模板工厂，改名 `createStyleStoryScriptPipeline`）；短剧进度 / 引导持久化（`deriveShortDramaProgress`、`read/persistShortDramaGuideDismissed`）不搬 |
| `lib/canvas/image-to-previs-agent.ts` | **要拆**。`modelSupportsImageInspection` / `selectImageInspectionModel` 是通用「模型是否支持读图」判定，被 Agent 面板与节点文本检测依赖 | 拆出 `image-inspection-model.ts`（保留）；`buildImageToPrevisAgentPrompt` / `buildImageToPrevisDisplayText` / `IMAGE_TO_PREVIS_AGENT_INSTRUCTION` 不搬 |
| `lib/canvas/cinematic-video-tools.ts` | **死模块**。全仓零入边 | 不搬 |

角色库组件（`character-outfits.ts` / `character-media-library.tsx` / `character-outfit-bar.tsx` / `canvas-character-*.tsx`）随之**保留**，它们不是短剧专属，属于角色一致性能力。

### 1.2 保留文件里的裁点（必须逐处删分支，不能整文件丢）

这些文件要保留，但内部含指向排除功能的 import / 条件分支。实施时按下表逐处裁掉，并保证裁后不留 import：

| 文件 | 裁点 | 处理 |
| --- | --- | --- |
| `pages/canvas/project.tsx` | 第 47–48 行 `CanvasDramaSidebar` / `CanvasDramaAdoptModal`；第 96 行 `CanvasPrevisNodePanel`；第 170/186/187 行三个 drama/previs hook；第 213 行 previs workbench lazy import；第 273/544/1801/2648/2670/2951/3008/3219/3561 行的 `shortDramaEnabled` 分支；第 1754 行 `useCanvasPrevis(...)`；第 1784 行 `useCanvasShortDrama(...)`；第 2484 行 Previs 面板挂载 | 整段删除；`shortDramaEnabled` 及其派生常量一并删；保留第 112 行的通用图片检查能力 |
| `pages/canvas/canvas-project-top-bar.tsx` | 第 13 行 `CanvasShortDramaProgress` 类型；第 41–42 行 `kind?: "drama"`；第 164–166 行 `kind === "drama"` 分支 | 删除 drama 分支，保留项目上下文与普通链接 |
| `components/canvas/canvas-cloud-agent-panel-parts.tsx` | 第 19 行 `Live2DAvatar` import；第 50/76/146/172/198–205 行 live2d 头像分支 | 删除 live2d 分支，只保留 bundle / orb 两种头像 |
| `components/canvas/canvas-cloud-agent-panel.tsx` | `modelSupportsImageInspection` / `selectImageInspectionModel` 的 import 改指向 `image-inspection-model.ts` | 改 import，逻辑不变 |
| `components/canvas/canvas-node-text-detection.ts` | 同上 | 改 import |
| `lib/canvas/canvas-workflow-builder.ts` | 第 8 行 `createShortDramaPipeline` import；第 112 行调用 | 改指向 `canvas-workflow-template.ts` 的 `createStyleStoryScriptPipeline` |
| `lib/canvas/canvas-storyboard-operations.ts` | 第 5 行 import；第 9 行调用 | 同上 |
| `components/canvas/canvas-node-generation.ts` | 第 24 行 `official-character-generation`、第 25 行 `character-outfits` | **保留**（角色库属保留范围） |

这条清单本身就是 M5.2 的验收项之一：裁完后「保留集 → 排除集」的依赖检查必须为零（§1.3）。

### 1.3 CI 依赖边界检查（新增闸口）

在 `verify:conventions` 增加一个脚本：对 `frontend/src/lib/canvas`、`frontend/src/components/canvas`、`frontend/src/pages/canvas` 做静态 import 扫描，若保留集文件 import 了 §1 排除清单里的模块，直接失败。已实测：改完后一旦漏掉 §1.2 任一处，该脚本就会红——这就是它的存在理由。

---

## 2. 依赖总图

```text
X1 契约生成 ─┬─▶ M2 canonical/operations 纯函数 ─▶ M1 表+写入口 ─┬─▶ M5 前端编辑器 ─┬─▶ M4 协作/历史
             │                    （M3 媒体+租约、M7 生成挂在 M1 上）              └─▶ M6 分享
             └─▶ E0 电商契约 ─▶ E1 分析 ─▶ E2 策划 ─▶ E3 执行 ─▶ E4 知识/技能/品类 ─▶ E5 后台
                                                                    │
M0 基础设施（Postgres+Redis）──────────────────────────────────────┘
                                        M3+M4 ─▶ A1 画布 Agent ─▶ A2 电商×画布桥梁
```

- **X1 / M2 / E0 可脱离 M0 先做**（纯逻辑、类型、数据文件）。
- M0 之后 M1（表 + 唯一写入口）先落地，M3 / M7 依次挂在 M1 上；M4 的 WS 依赖 M1 的 revision 语义。
- A1 依赖 M3 + M4（租约与 WS 就绪）。

---

## 3. X 横切车道

### X1 · 契约生成与类型单一来源（2–3d）
- **目标**：画布操作契约只有一份定义，前端类型由它生成，避免手抄漂移。
- **落点**：
  - `backend/src/canvas/domain/operations.contract.ts`（唯一源，含 request / operation / node / connection 类型）
  - `scripts/gen-canvas-contract.ts`（读 DTO/类型 → 输出前端类型）
  - 产物 `frontend/src/types/canvas.generated.ts`
  - CI：`npm run gen:canvas-contract -- --check`
- **依赖**：无。
- **验收**：干净工作区 `--check` 返回 0；手改生成产物未同步源文件时 CI 红。
- **风险**：上游生成器读 Go 结构体（`contract/generate/main.go`），本仓要改为读 TS 源；先固定「只从 `domain/operations.contract.ts` 生成」这一边界。

### X2 · 错误码与响应信封登记（1d）
- **目标**：`423xx`（画布）与 `424xx`（电商）两段进文档与代码，不与 `422xx` 混。
- **落点**：`docs/api-contract.md` §2；`docs/error-copy.md`；`backend/src/common/app.exception.ts` 注释；前端 `ApiError.code` 消费点。
- **依赖**：无（文档与常量先行）。
- **验收**：码表与文档一致、无重复码；`42309` 同时被「设置总开关」与「存储只读」引用属预期（语义同为「写入被关闭」，文案区分）。
- **风险**：码段与既有 `422xx` 语义重叠 → 交叉表逐码核对，不复用既有码。
- **工作量**：1d。

### X3 · 前端模块约定例外登记（1d）
- **目标**：文档化「画布域用 `lib / services / stores / pages` 四层」。
- **落点**：`docs/design/standards/frontend-module-conventions.md`；对应模块导入测试白名单。
- **依赖**：无。
- **验收**：导入方向测试对画布域放行、对其他域仍严格。
- **风险**：白名单过宽导致其他域绕过 → 只按目录前缀精确放行。

### X4 · 旧组件与旧依赖禁用闸口（1–2d）
- **目标**：禁止引入上游旧 UI 库、Fabric、socket.io 与短剧/3D 依赖。
- **落点**：扩展现有 `verify:conventions` 脚本；`frontend/package.json` 审查规则；禁止文件名清单见 §1。
- **依赖**：§1 排除清单定稿。
- **验收**：故意加一条 `import antd`、或新建 `previs-*.ts`，闸口红。
- **风险**：误伤合法依赖 → 先在干净分支跑一遍确认零误报。

### X5 · 上游 NOTICE 与派生声明（0.5d）
- **目标**：MIT 归属合规。
- **落点**：仓库 `NOTICE`；`README.md` 的致谢段。
- **依赖**：无。
- **验收**：写明 Copyright (c) 2026 ddcat and Open AI Canvas contributors，MIT。
- **风险**：派生声明与许可证冲突 → 保持 MIT 原文，不追加限制条款。

---

## 4. M 画布车道

### M0 · 基础设施迁移（PostgreSQL + Redis）（15–25d）

- **目标**：主库切 Postgres、Redis 成为生产硬依赖、备份与测试库改造。**画布任何表都不在此前建。**
- **逐文件落点**：

| 文件 | 改动 |
| --- | --- |
| `backend/prisma/schema.prisma` | `datasource db { provider = "postgresql" }`；生成 Postgres client 到 `src/generated/prisma` |
| `backend/prisma/schema.sqlite.prisma` | 停止作为开发主源；脚本 `prisma:sync-sqlite` 改为仅历史兼容或删除（与 `CLAUDE.md` §0 同批改口径） |
| `backend/src/prisma/create-prisma-client.ts` | 按 `DATABASE_URL` 协议选择 adapter；Postgres 走 `@prisma/adapter-pg` |
| `backend/src/prisma/prisma.service.ts` | 注入 `PrismaPg`；移除 `PrismaBetterSqlite3` 分支 |
| `backend/prisma.config.ts` | `datasource.url = process.env.DATABASE_URL`，不再允许 `file:` |
| `backend/prisma/migrations/**` | 在空库重生成 baseline（`migrate dev --name baseline`），之后统一 `migrate deploy` |
| `backend/scripts/db-url.js` | `NODE_ENV=test` 且缺 `TEST_DATABASE_URL` 时抛错，不回落 SQLite |
| `backend/src/config/env-files.ts` | 与 `db-url.js` 档位规则逐字一致 |
| `backend/src/config/env.validation.ts` | 新增 `REDIS_URL` / `CANVAS_SHARE_SECRET` / `CANVAS_WS_TICKET_TTL` / `CANVAS_WRITE_BODY_LIMIT` / `TEST_DATABASE_URL` |
| `backend/.env.example`、三档 env | 同步上述变量 |
| 新增 `backend/src/redis/{redis.module.ts,redis.service.ts,redis.types.ts}` | `@Global`，启动期 `PING` 探测；`/health/ready` 纳入 |
| `backend/src/admin/backup.service.ts` | 重写为 `pg_dump --format=custom` + `pg_restore --list` 校验 + `pg_restore --clean` 恢复 |
| `backend/Dockerfile` | 运行镜像加 `postgresql-client` |
| `docker-compose.yml` / `docker-compose.production.yml` | 加 `postgres:16-alpine` / `redis:7-alpine`，健康检查、持久卷、`depends_on` healthy |
| `frontend/vite.config.ts` | `/api` 代理加 `ws: true` |
| `frontend/nginx.conf.template` | `/api/` 增加 `Upgrade` / `Connection` / `proxy_read_timeout 3600s` / `client_max_body_size 8m` |
| `backend/src/main.ts` | 新增 `isCanvasOperationsPath()`，命中时用独立 `express.json({ limit: '5mb' })`，其余路径维持 100KB |
| `backend/vitest.config.mts` + 测试辅助 | 每文件独立 Postgres schema；`TRUNCATE … RESTART IDENTITY CASCADE` 复位 |
| `backend/src/cache/cache.module.ts` | 多实例语义改 Redis 广播（缓存失效、全局限流、定时任务锁） |

- **依赖**：无（但阻塞 M1 及之后全部）。
- **验收**：
  - `npm --prefix backend test` 全绿（Postgres schema 隔离）。
  - 生产门禁：`DATABASE_URL` 非 `file:` 且可连通；`REDIS_URL` 非空、scheme 合法、启动期连通；否则拒绝启动。
  - `/health/ready` 含 Redis 探针；内存降级仅在 development / test。
  - 备份 `pg_dump` + `pg_restore --list` 通过；**恢复演练**记录写进 `docs/testing.md`。
  - `npx ts-node -T scripts/probe-environments.ts` 通过。
- **风险**：波及脚本 / seed / smoke / db-url / 备份；必须独立完成并演练，不与画布混做。

---

### M1 · 画布表与唯一写入口（20–30d）

- **目标**：7 张表 + `PATCH /canvas-projects/:id/operations` 全协议 + 幂等回执 + revision CAS + ETag 读取。
- **逐文件落点**：

| 文件 | 职责 |
| --- | --- |
| `backend/prisma/schema.prisma` | §5.1 的 7 张表 + `Project.origin` + `User.canvases` / `Asset.snapshotResources` 反向关系 |
| `backend/src/canvas/canvas.module.ts` | 模块装配，注册在 `GenerateModule` 之后、`ProxyModule` 之前 |
| `backend/src/canvas/canvas-projects.controller.ts` | 列表 / 读取（ETag）/ 删除；活跃租约时删除拒绝 |
| `backend/src/canvas/canvas-operations.controller.ts` | `PATCH /:id/operations`；DTO 校验；5 MiB body |
| `backend/src/canvas/application/operations.service.ts` | 写入算法编排（锁 → 回执 → 应用 → 校验 → CAS → 回执落结果） |
| `backend/src/canvas/application/mutation-receipt.service.ts` | 回执插入 / 读取 / TTL 清理 |
| `backend/src/canvas/application/document.service.ts` | 读文档、行字段覆盖 payload、分页 |
| `backend/src/canvas/domain/operations.apply.ts` | 7 种操作应用 + diff + setPath + 叶子基线（纯函数） |
| `backend/src/canvas/domain/canonical.ts` | 退役迁移、`SnapshotHash`、digest（M2 交付，此处消费） |
| `backend/src/canvas/domain/errors.ts` | `42301`–`42312` 常量与映射 |
| `backend/src/canvas/infra/canvas.repository.ts` | `FOR UPDATE`、条件更新、事务 |
| `backend/src/canvas/infra/canvas-mutex.ts` | per-canvas 进程内互斥 |
| 对应 `*.spec.ts` | 见验收 |

- **依赖**：M0、M2、X1。
- **验收**：
  - 首建、幂等重放、摘要冲突 `42305`、字段基线冲突 `42301`、对象缺失 `42302`、CAS `42303`、非法基线 `42306`。
  - 行锁 + 条件更新，`rowCount !== 1` → `42303`；删除后的画布不被迟到写入复活。
  - 回执与文档更新同一事务；TTL 7 天清理任务。
  - `GET /:id` ETag `W/"canvas-<revision>"`，304 不套信封。
  - owner 隔离：越权读 / 写 404。
  - 5 MiB body 只作用于该路由。
- **风险**：BigInt 输出前 `Number()`；`create_canvas` 不能带 `baseRevision > 0`。

---

### M2 · 文档与 operations 纯函数（8–12d，可先于 M0 做）

- **目标**：把与数据库无关的规则全部做成可单测纯函数，这是 M1 的地基。
- **逐文件落点**：

| 文件 | 职责 | 上游对照 |
| --- | --- | --- |
| `backend/src/canvas/domain/canonical.ts` | `canonicalizeDocument`：`markdown→text(textFormat=markdown)`、`html/svg/chart→text(plain)`、`chart` 删 `chartKind`、`compare` 空 content 由入边生成「对比参考」+ `@[node:id]`；删 `remoteContentHash`；无退役节点 `changed=false` 原样返回 | `document/canonical.go` |
| 同上 | `SnapshotHash(doc)`：排除 `id/viewport/updatedAt/revision/createdAt`、忽略空 `title/projectId`、剥节点时间戳、缺失数组归一 `[]`、未知字段参与 | `document/canonical.go` |
| 同上 | `CanvasOperationsDigest(req)`：`editProofs` 置 nil 后 canonical sha256 | `operations.go` |
| `backend/src/canvas/domain/operations.apply.ts` | `applyCanvasOperations`、`diffCanvasDocuments`、`setCanvasPath`、叶子路径工具 | `operations.go` |
| `backend/src/canvas/domain/json.canonical.ts` | canonical JSON：键排序、拒绝 `undefined/NaN/Infinity`、最短数字表示 | `operations.go` |
| 对应 `*.spec.ts` | 见下 | 移植 `canonical_test.go` / `operations_test.go` 用例 |

- **依赖**：X1。
- **验收**（对应上游 `canonical_test.go` / `operations_test.go` 的移植 + 新增）：
  - 5 类退役节点迁移逐项正确；二次迁移幂等；无退役节点时逐字节原样。
  - `SnapshotHash` 的每一项忽略规则各一条用例；未知字段改变会导致哈希变化。
  - digest 忽略 `editProofs`。
  - diff：新增 / 删除 / 叶子 patch / `before` 基线 / `expected` 缺失幂等 / `updatedAt` 不参与基线。
  - 任务围栏相关纯函数：`hasTaskIdentityFence`、`taskTimestampPatchIsMergeable`、`canvasNodeBookkeepingFields={updatedAt}`。
- **风险**：canonical JSON 跨语言不一致 → `v1` 前缀，迁移窗口不复用旧回执。

---

### M3 · 媒体引用与编辑租约（10–15d）

- **目标**：节点资源归属校验、租约三动作、`editProofs` 的 authored 字段保护。
- **逐文件落点**：

| 文件 | 职责 |
| --- | --- |
| `backend/src/canvas/application/media-reference.service.ts` | 扫描节点资源字段收集 `assetId`；校验本人 `visible` 且项目未软删；`42308` / `42307` |
| `backend/src/canvas/application/edit-lease.service.ts` | acquire / renew / release；30s TTL；`42304` |
| `backend/src/canvas/canvas-lease.controller.ts` | `POST /:id/edit-lease` |
| `backend/src/canvas/domain/authored-fields.ts` | authored 白名单与 diff 判定 |

- **依赖**：M1。
- **验收**：
  - 引用必须本人 `visible` 资产；缺失 `42308`、未就绪 `42307`。
  - 租约冲突 `42304`，过期可抢占，release 必须匹配凭据。
  - authored 字段（`title`；`metadata.content/richText`（text/markdown/script）；`metadata.prompt/composerContent`；`metadata.generationSpec.prompt`）无凭据改写被拒。
  - 非 authored（`taskId/taskStatus/content` 回填）不需要租约。
- **风险**：锁整个节点会阻塞「结果回填 vs 用户改提示词」，必须按白名单。

---

### M4 · 协作、快照、历史（25–35d）

- **目标**：WS 票据 / 房间 / presence / invalidate、快照节流、历史回滚、资源引用保护。
- **逐文件落点**：

| 文件 | 职责 |
| --- | --- |
| `backend/src/canvas/canvas-realtime.ts` | 原生 `ws` 挂到 HTTP server；`upgrade` 路径匹配、Origin 校验、票据消费、`maxPayload` 32 KiB |
| `backend/src/canvas/infra/ws-ticket.service.ts` | 生成 / `SET NX EX 60` / `GETDEL`；无内存回退 |
| `backend/src/canvas/infra/redis-hub.ts` | 房间 pub/sub、`source` 去重、`hello`、设备号 sorted set + Lua |
| `backend/src/canvas/application/realtime-hub.service.ts` | `invalidate`、presence 扇出、心跳复核、慢消费者 128 条断开 |
| `backend/src/canvas/application/snapshot.service.ts` | 5 分钟节流、20 条上限、`reason`、旧文档语义、资源扫描 |
| `backend/src/canvas/canvas-history.controller.ts` | 列表 / 单快照 / restore（必须带 revision） |
| `backend/src/canvas/application/document.service.ts` | restore 事务：强制快照 → 覆盖但保留 `id/projectId/createdAt` → `revision+1` → 回执 |
| `frontend/src/services/canvas/realtime.ts` | 票据 → 连接 → 退避重连 → presence |
| `frontend/src/pages/canvas/use-canvas-operation-history.ts` 等 | 历史抽屉与回滚 |

- **依赖**：M0、M3、M5。
- **验收**：
  - 一次性 60s 票据，`GETDEL` 消费；失败统一 `close(1008)`。
  - 客户端只能发 `presence`；80 条/s；`drag` ≤ 20 节点。
  - 设备号 1..64，房间上限 64，Redis 故障直接失败不回退。
  - 15s 心跳 + 身份复核（用户 active、tokenVersion 未变、画布仍属本人）。
  - 快照：内容变化且距上次 ≥5 分钟才写；20 条上限；回滚新增 revision。
  - `Asset` 删除前检查 `CanvasSnapshotResource`，被引用则 409。
  - 文档写入不依赖 Redis。
- **风险**：多实例状态必须收敛到 Redis，否则各自计数。

---

### M5 · 前端引擎移植 + 编辑器（45–65d；子任务 34–46d + 联调与 `project.tsx` 拆分返工 11–19d）

这是最大的一块。分 3 个子任务（M5.1 纯逻辑 → M5.2 渲染与页面 → M5.3 样式与取件），工期 18–24 + 12–16 + 4–6 = 34–46d；差额用于 `project.tsx` 拆分、跨层联调与大文档性能调优。

#### M5.1 纯逻辑引擎（`lib/canvas` 198 源文件 + 3 测试）（18–24d）

**落点**：`frontend/src/lib/canvas/**`，与上游同名同职责。逐文件职责如下（簇内文件数已核对，合计 198 源文件 + 3 测试）。

**簇 1 · 文档与操作（10）**

| 文件 | 职责 |
| --- | --- |
| `canvas-document.ts` | 文档模型、章节标题识别、文档级查询 |
| `canvas-operation-contract.ts` | 操作类型与构造器、能力/插件门控 |
| `canvas-sync-rebase.ts` | 三方 rebase、按字段合并、富文本/文本合并 |
| `canvas-storage-revision.ts` | 本地 revision、tombstone、快照落盘 |
| `canvas-content.ts` | 内容快照（排除 viewport/updatedAt/revision/hash） |
| `sync-recovery.ts` | 同步待定错误与恢复状态 |
| `migrate-canvas-node-model.ts` | 本地恢复 / 导入边界的退役类型归一（与后端 canonical 同口径） |
| `canvas-persistent-nodes.ts` | 轮询字段剥离、持久化节点快照 |
| `canvas-editor-state.ts` | 编辑命令 ref 同步提交、快照发布 |
| `canvas-project-domain.ts` | 项目领域派生（父子节点、锚点、分镜行引用） |

**簇 2 · 视口与渲染（11）**

| 文件 | 职责 |
| --- | --- |
| `canvas-viewport.ts` | 变换、包围盒、视口内筛选 |
| `canvas-live-viewport.ts` | 3 个 `canvas:*preview` 事件常量与发布 |
| `canvas-leafer-viewport.ts` | 覆盖层视口比例钳制（0.85–1.25，最小 scale 0.05） |
| `canvas-render-budget.ts` | `CANVAS_MAX_RENDERED_NODES=720` / `CONNECTIONS=5000`、渲染 padding |
| `canvas-node-lod.ts` | LOD 三档 `shell/preview/full`，滞回 0.23/0.27 |
| `canvas-spatial-index.ts` | cell 1024 空间索引 |
| `canvas-overlay-layout.ts` | `canvas:node-panel-layout` 事件与面板布局缓存 |
| `canvas-wheel.ts` | 离散滚轮判定（含 Windows 125%） |
| `canvas-wheel-intent.ts` | 滚轮意图选择器、悬停/手势阈值 |
| `canvas-layout-snapshot.ts` | 仅几何/拓扑复用的布局快照 |
| `canvas-portrait-texture.ts` | 人像质感参数与提示词构造 |

**簇 3 · 布局与连线（9）**

| 文件 | 职责 |
| --- | --- |
| `canvas-layout.ts` | 行/列/网格、六向对齐、分道布局 |
| `canvas-connection-policy.ts` | 连线合法性、音频参考容量、输入种类与上限 |
| `canvas-connection-index.ts` | 连线端点索引 |
| `canvas-connection-hit.ts` | 连线命中、句柄位置、分镜/批量表行句柄 |
| `canvas-connection-tilt.ts` | 连线接近角锁定 |
| `canvas-connection-visibility.ts` | 隐藏连线本地偏好 |
| `canvas-frame.ts` | Frame 分组、折叠、包围 |
| `canvas-connected-node-placement.ts` | 连线后新节点落位 |
| `canvas-grid-split.ts` | 宫格切分预设（最多 5×5，间距 48） |

**簇 4 · 节点与编辑（21 源文件，另含 1 个上游测试）**

| 文件 | 职责 |
| --- | --- |
| `canvas-node-copy.ts` | 复制节点、`_copyN` 后缀、重置生成元数据 |
| `canvas-node-search.ts` | 节点搜索（标题、产出模型、时间） |
| `canvas-node-visibility.ts` | 包围盒相交、Frame 折叠可见性 |
| `canvas-node-stack-order.ts` | 绘制顺序（会话内，不持久化） |
| `canvas-node-task-state.ts` | 「是否生成中」判定（历史 taskId 不是锁） |
| `canvas-node-timestamps.ts` | 节点创建/更新时间回退取值 |
| `canvas-node-asset.ts` | 节点 ↔ Asset 映射与转换 |
| `canvas-node-prompt.ts` | 写节点提示词并同步 generationSpec |
| `canvas-node-prompt.test.ts` | 上游测试，等价移植 |
| `canvas-node-resize-motion.ts` | 节点尺寸动画 |
| `node-resize-geometry.ts` | 四角缩放几何 |
| `canvas-selection.ts` | 选择策略（矩形/命中/修饰键） |
| `canvas-shortcuts.ts` | 快捷键目录与匹配 |
| `canvas-prompt-editor-size.ts` | 提示词编辑器插引用、尺寸自适应 |
| `canvas-reference-image-size.ts` | 图生图默认尺寸跟随参考图 |
| `canvas-reference-slots.ts` | 引用槽位编号器（image/character/drawing/video/audio/text） |
| `canvas-reference-stability.ts` | 引用集合稳定性比较 |
| `canvas-resource-references.ts` | 资源引用收集、`@[node:id]` 归一 |
| `canvas-task-state.ts` | 任务状态与批量产出待定判定 |
| `canvas-task-mutation.ts` | 任务字段 patch 构造、围栏字段常量 |
| `canvas-emotion.ts` | 情绪节点参数 |
| `canvas-node-size.ts` | 节点尺寸换算与钳制 |

**簇 4b · 角色库（2，通用能力）**

| 文件 | 职责 |
| --- | --- |
| `canvas-character-reference.ts` | 角色引用归一、角色卡刷新、多视图/一致性提示词 |
| `official-character-generation.ts` | 官方角色快照适配为生成输入 |

**簇 5 · 生成（11）**

| 文件 | 职责 |
| --- | --- |
| `canvas-generation-batch.ts` | 批次状态、容量错误识别 |
| `canvas-generation-submission.ts` | 提交载荷构造、提示词指纹 |
| `canvas-generation-result.ts` | 结果提交到节点、媒体版本登记 |
| `canvas-generation-task-sync.ts` | 任务轮询 → 结果回填、子节点落位（742 行，最大单文件） |
| `canvas-generation-layout.ts` | 产出节点布局 |
| `canvas-generation-title.ts` | 产出标题生成 |
| `canvas-generation-input-prompt.ts` | 排队与即时生成共用提示词准备 |
| `canvas-image-batch-retry.ts` | 批量重试 |
| `canvas-starter.ts` | 空画布引导 / 自由模式判定 |
| `generation-contract.ts` | 生成契约读写（`readNodeGenerationSpec`、`resolveGenerationSelection`） |
| `generation-contract.generated.ts` | 由 X1 生成，不手改 |

**簇 6 · 媒体与图像（19）**

| 文件 | 职责 |
| --- | --- |
| `canvas-media-download.ts` | 媒体下载 |
| `canvas-media-preview.ts` | 视频/音频预览 URL |
| `canvas-media-versions.ts` | 媒体版本记录与切换 |
| `canvas-image-data.ts` | 图片数据、切分参数 |
| `canvas-image-source.ts` | 图片来源解析 |
| `canvas-image-presets.ts` | 图片档位预设 |
| `canvas-image-rotation.ts` | 旋转 |
| `canvas-image-edit-copy.ts` | 图生图编辑文案 |
| `canvas-image-layer-plan.ts` | 图层拆分计划 |
| `canvas-image-layer-region.ts` | 图层区域 |
| `canvas-image-layer-strategy.ts` | 图层策略 |
| `canvas-image-layers.ts` | 图层组 |
| `canvas-audio-voice-bindings.ts` | 音频音色绑定 |
| `canvas-audio-waveform.ts` | 波形数据 |
| `canvas-collage.ts` | 拼贴 |
| `canvas-color-grade.ts` | 调色参数 |
| `canvas-face-detection.ts` | 人脸检测 |
| `canvas-face-detector.worker.ts` | 人脸检测 worker |
| `produced-model.ts` | 产出模型标识与搜索词 |

**簇 7 · 视频（13 源文件，另含 1 个上游测试）**

| 文件 | 职责 |
| --- | --- |
| `canvas-video-depth.ts` | 深度参数 |
| `canvas-video-enhance.ts` | 增强 |
| `canvas-video-enhance.test.ts` | 上游测试，等价移植 |
| `canvas-video-frame.ts` / `canvas-video-frame-nodes.ts` | 帧抽取与帧节点 |
| `canvas-video-hover-preview.ts` | 悬停预览 |
| `canvas-video-merge.ts` / `canvas-video-merge-args.ts` | 合并与参数 |
| `canvas-video-processing.ts` | 处理状态 |
| `canvas-video-reference-mode.ts` | 参考模式 |
| `canvas-video-regeneration.ts` / `canvas-video-remake.ts` | 重生成 / 重做 |
| `canvas-video-segment.ts` / `canvas-video-segment-args.ts` | 分段与参数 |

**簇 8 · 绘图（5）**

| 文件 | 职责 |
| --- | --- |
| `canvas-drawing-engine.ts` | 引擎选择（native/tldraw/excalidraw） |
| `canvas-drawing-storage.ts` | 绘图文档持久化 |
| `canvas-drawing-reference.ts` | 绘图引用 |
| `canvas-drawing-tldraw-document.ts` | tldraw 文档模型 |
| `canvas-drawing-excalidraw-document.ts` | Excalidraw 文档模型 |

**簇 9 · 分镜与批量表（18）**

| 文件 | 职责 |
| --- | --- |
| `canvas-batch-table.ts` | 批量表几何、行列 |
| `canvas-batch-table-state.ts` | 表状态 |
| `canvas-batch-window.ts` | 虚拟行窗口（阈值 + overscan） |
| `canvas-batch-connection.ts` | 表行连线 |
| `canvas-batch-references.ts` | 行引用、待定产出 |
| `canvas-batch-row-equality.ts` | 行相等（缩略图/标签/就绪/签名消费字段） |
| `canvas-batch-storyboard.ts` | 分镜行字段集 |
| `canvas-batch-input-signature.ts` | 输入签名（FNV-1a，跨比较稳定） |
| `canvas-batch-input-snapshot.ts` | 输入快照（只存定位与文本） |
| `canvas-storyboard-assets.ts` | 分镜资产绑定 |
| `canvas-storyboard-context.ts` | 分镜上下文 |
| `canvas-storyboard-layout.ts` | 分镜布局与行高 |
| `canvas-storyboard-materializer.ts` | 分镜物化为节点 |
| `canvas-storyboard-operations.ts` | 分镜操作 |
| `canvas-storyboard-progress.ts` | 分镜进度 |
| `canvas-project-chapter-dnd.ts` | 章节拖拽 |
| `chapter-asset-breakdown.ts` | 章节资产拆解 |
| `project-chapter-storyboard.ts` | 项目章节分镜 |

**簇 10 · 导入导出与上传（5）**

| 文件 | 职责 |
| --- | --- |
| `tapnow-import.ts` | TapNow 画布导入 |
| `libtv-import.ts` | LibTV 导入 |
| `jimeng-import.ts` | 即梦导入 |
| `canvas-export.ts` | 导出 |
| `canvas-file-upload.ts` | 文件上传转节点 |

**簇 11 · 素材与样式（10）**

| 文件 | 职责 |
| --- | --- |
| `canvas-asset-catalog.ts` | 资产分类目录 |
| `canvas-asset-dnd.ts` | 素材拖拽载荷类型 |
| `canvas-asset-handoff.ts` | 素材交接去重 |
| `style-profile.ts` | 风格档案 |
| `canvas-style-system.ts` | 风格系统 |
| `canvas-style-execution.ts` | 风格执行 |
| `canvas-appearance.ts` | 画布外观主题 |
| `canvas-folder-theme.ts` | 文件夹主题 |
| `canvas-aceternity-style.ts` | 悬浮件样式 token |
| `camera-prompt-library.ts` | 运镜提示词库（315 行） |

**簇 12 · 文本与富文本（7）**

| 文件 | 职责 |
| --- | --- |
| `canvas-text-format.ts` | 文本格式判定 |
| `canvas-text-mention.ts` | @ 引用解析 |
| `canvas-text-merge.ts` | 文本合并（三方） |
| `canvas-text-scale.ts` | 文本缩放 |
| `canvas-rich-text.ts` | 富文本模型 |
| `canvas-mention-menu-navigation.ts` | 引用菜单导航 |
| `canvas-skill-mentions.ts` | 技能 @ 引用 |

**簇 13 · 图像编辑工具（4）**

| 文件 | 职责 |
| --- | --- |
| `image-crop-selection.ts` | 裁剪选区 |
| `image-mask-document.ts` | 遮罩文档 |
| `image-operation-plan.ts` | 图像操作计划 |
| `image-region-edit.ts` | 局部重绘 |

**簇 14 · 注册表（14）**

| 文件 | 职责 |
| --- | --- |
| `node-registry/node-definition.ts` | 节点定义类型（§3.3 契约） |
| `node-registry/node-registry.ts` | 注册表查询（`getNodeDefinition` / `getNodeListLabel` / 输入种类） |
| `node-registry/index.ts` | barrel |
| `node-registry/definitions/builtin-nodes.tsx` | 13 内建节点 traits 与尺寸 |
| `node-registry/definitions/index.ts` | 定义聚合 |
| `tool-registry/tool-definition.ts` | 工具定义类型 |
| `tool-registry/tool-registry.ts` | 工具注册与查询 |
| `tool-registry/tool-persistence.ts` | 工具偏好持久化 |
| `tool-registry/index.ts` | barrel |
| `tool-registry/definitions/add-node-menu-tools.tsx` | 添加节点菜单 |
| `tool-registry/definitions/main-toolbar-tools.tsx` | 主工具栏 |
| `tool-registry/definitions/node-hover-tools.tsx` | 节点悬浮工具 |
| `tool-registry/definitions/selection-toolbar-tools.tsx` | 选择工具条 |
| `tool-registry/definitions/index.ts` | 定义聚合 |

**簇 15 · Agent 前端纯逻辑（29 源文件，另含 1 个上游测试）**（随 A1 一起交付，先列在此处避免漏项）

| 文件 | 职责 |
| --- | --- |
| `agent-appearance.ts` | Agent 外观文案 |
| `agent-approval-presentation.ts` | 审批卡展示模型 |
| `agent-canvas-actions.ts` | 画布动作解析 |
| `agent-canvas-entrance.ts` | 新节点入场错峰 |
| `agent-canvas-focus.ts` | 镜头跟随目标 |
| `agent-canvas-patch.ts` | Agent patch 构造 |
| `agent-canvas-snapshot.ts` | 快照比较（排除 viewport/updatedAt） |
| `agent-canvas-undo.ts` | 撤销 |
| `agent-composer-attachments.ts` | 附件转节点引用 |
| `agent-context-budget.ts` | 上下文预算 |
| `agent-context-budget.test.ts` | 上游测试，等价移植 |
| `agent-context-usage.ts` | 用量读数 |
| `agent-debug-export.ts` | 诊断导出（密钥脱敏） |
| `agent-error-presentation.ts` | 错误呈现 |
| `agent-launcher-position.ts` | 启动器位置 |
| `agent-media-approval.ts` | 媒体审批 |
| `agent-operation-feed.ts` | 操作流水折叠 |
| `agent-outbox.ts` | 本机发送队列（排队/插话） |
| `agent-panel-dock.ts` | 面板停靠偏好 |
| `agent-panel-layout.ts` | 浮动窗口位置（v2 键） |
| `agent-prompt-prefill.ts` | 提示词预填 |
| `agent-reply-options.ts` | 编号选项识别 |
| `agent-tool-presentation.ts` | 工具清单（与后端工具名对齐） |
| `agent-tool-retry.ts` | 工具重试 |
| `cloud-agent-events.ts` | 事件模型 |
| `cloud-agent-follow.ts` | 跟随 |
| `cloud-agent-media-batch.ts` | 媒体批次 |
| `cloud-agent-model-restore.ts` | 模型恢复 |
| `cloud-agent-plan.ts` | 计划展示 |
| `canvas-agent-camera-follow.ts` | 镜头跟随开关 |

**簇 16 · 其他（10）**

| 文件 | 职责 |
| --- | --- |
| `canvas-context-discovery.ts` | 上下文发现 |
| `canvas-context-summary.ts` | 上下文摘要 |
| `canvas-project-generation.ts` | 项目级生成编排（636 行） |
| `canvas-tool-presentation.ts` | 工具展示 |
| `canvas-workflow-builder.ts` | 工作流构建 |
| `canvas-workflow.ts` | 工作流模型 |
| `project-asset-link-queue.ts` | 项目资产关联队列 |
| `resource-storage-status.ts` | 资源存储状态 |
| `skill-drafting.ts` | 技能草稿 |
| `task-ticker.ts` | 任务轮询节奏器 |

`produced-model.ts` 计入簇 6，`canvas-agent-camera-follow.ts` 计入簇 15，均不重复计。

- **验收**：每个簇的纯函数有 Vitest 用例；保留 5 个不变量（方案 §3.2 末段）；上游 `lib/canvas` 的 3 个测试等价用例跑绿。
- **风险**：`canvas-generation-task-sync.ts`（742 行）、`canvas-project-domain.ts`（703）、`canvas-resource-references.ts`（658）、`canvas-project-generation.ts`（636）是四个大文件，改名前先写行为测试。

#### M5.2 渲染与交互层（12–16d）

- **落点**：`frontend/src/components/canvas/**`（179 个 `.ts/.tsx` + 19 个保留 css）+ `frontend/src/pages/canvas/**`（55 个 `.ts/.tsx` + 2 个 css）。
- **分组**（每组都逐文件重画为 shadcn，不保留上游组件库；括号内为文件数，合计 179）：

| 组 | 文件数 | 代表文件 | 要点 |
| --- | --- | --- | --- |
| 画布骨架 | 16 | `canvas-viewport` `canvas-node` `canvas-connections` `canvas-overlay-layer` `canvas-leafer-graphics-layer` `canvas-collaboration-layer` `canvas-mini-map` `canvas-zoom-controls` `canvas-zoom-readout` `canvas-connection-drafts` `canvas-presence-renderer` `canvas-node-{action,graph}-context` `canvas-creative-interaction` `canvas-focus-mode-bar` `canvas-node-resize-motion` | DOM 世界层 + SVG 连线 + Leafer 覆盖层 |
| 节点卡片与内容 | 28 | 卡片：`canvas-frame-node` `canvas-script-node` `canvas-script-node-parts` `canvas-script-editor` `canvas-script-editor-model` `canvas-script-editor-production` `canvas-batch-table-node` `canvas-character-reference-node` `canvas-config-node-panel` `canvas-config-composer` `canvas-emotion-workspace` `canvas-node-emotion-panel` `nodes/{ai-art-critique,color-grade,media-conversion,panorama}-node`；内容：`canvas-node-content` `canvas-node-media-content` `canvas-node-status-content` `canvas-node-text-detection` `canvas-node-generation` `canvas-markdown-text-preview` `canvas-audio-player` `canvas-video-preview-image` `canvas-subtitle-{overlay,text}` `canvas-image-{comparison,preview}` | 13 内建节点 + 插件节点渲染 |
| 弹窗与抽屉 | 37 | 节点编辑：`canvas-node-{angle,annotation,camera,crop,image-edit,layer-decomposition,lighting,region-edit,split,text-edit,upscale}-dialog`；视频：`canvas-video-{depth,enhance,frame,segment}-dialog`；其他：`canvas-text-editor-modal` `canvas-image-compare-modal` `canvas-media-version-modal` `canvas-node-search-modal` `canvas-history-drawer` `canvas-share-modal` `canvas-upload-modal` `canvas-delete-projects-dialog` `canvas-drawing-editor-modal` `canvas-drawing-{tldraw,excalidraw}-editor` `canvas-drawing-editor-types` `canvas-collage-dialog` `canvas-prompt-optimizer-drawer` `canvas-style-picker-modal` `canvas-pose-library-modal` `canvas-nine-grid-picker` `canvas-grid-split-picker` `canvas-panorama-config-modal` `canvas-image-toolbar-tools` `canvas-reference-audio-preview` `canvas-angle-scene` | Dialog / AlertDialog / Drawer |
| 提示词与 @ 引用 | 10 | `canvas-node-{prompt-panel,prompt-config,prompt-references,prompt-resize}` `canvas-mention-{chips,editable,hover-preview,menu}` `canvas-composer-references` `canvas-resource-mention-textarea` | 富文本编辑、引用胶囊 |
| 工作区面板 | 11 | `canvas-workspace-panel` `canvas-workspace-{asset,tool,task,history,node-list}-panel` `canvas-workspace-overlays` `canvas-workspace-{task-list-item,personal-asset-preview,video-thumbnail}` `canvas-active-task-panel` | resizable 分栏 |
| 素材与角色 | 20 | `canvas-asset-{tray,tree,view,preview}` `canvas-project-{asset-modal,card}` `asset-picker-modal` `canvas-file-{drop-overlay,upload-content}` `canvas-folder-{card,preview}` `style-asset-binding-modal` `style-profile-editor-modal` `storyboard-{asset-picker-modal,assets-cell}` `character-{media-library,outfit-bar,outfits}` `canvas-character-{library-modal,reference-modal}` | 上传 / 选择 / 绑定 / 角色一致性 |
| 生成设置浮层 | 16 | `canvas-{settings,image-settings,audio-settings,video-settings,camera-control,portrait-texture}-popover` `canvas-choose-{effect,image-style,motion}-picker` `batch-generation-settings-dialog` `canvas-{size,preset}-picker` `canvas-appearance-controls` `canvas-prompt-font-size-control` `canvas-image-layer-controls` `canvas-video-prompt-tools` | Popover + Slider + ToggleGroup |
| 工具栏与菜单 | 9 | `canvas-toolbar` `canvas-node-toolbar` `canvas-create-menu` `canvas-context-menu` `canvas-tool-menu` `canvas-tool-popover` `toolbars/{canvas-toolbar-more-menu,toolbar-settings-modal}` `canvas-anchored-dropdown` | DropdownMenu / Popover |
| 交互 hook | 10 | `use-canvas-{connection-tilt,create-commands,node-resize,text-lease}` `use-image-tool-source` `use-resolved-canvas-resource-references` `use-agent-{launcher-position,panel-dock,panel-layout,reasoning-preference}` | 复用 lib 纯函数 |
| Agent 面板 | 22 | `canvas-cloud-agent-{panel,chat-ui,composer,connectors,memory-cards,panel-parts,settings,media-batch-bar}` `canvas-cloud-agent-{attachments,events,outbox}` `canvas-agent-{history,welcome,reply-options,skill-library-modal,image-approval-settings,video-approval-settings}` `agent-{activity-icons,avatar-video,page-trail}` `art-critique/{ai-art-critique-modal,ai-art-critique-report}` | 随 A1 交付 |

- **页面层（`pages/canvas` 58 个 `.ts/.tsx` + 2 个 css；去掉 3 个短剧/Previs hook 后纳入 55 个，css 全保留）**：
  - 入口：`index.tsx`（项目库）、`project.tsx`（编辑器，**必须拆**）、`shared.tsx`（公开只读）。
  - 拆分 `project.tsx` 为：`use-canvas-project-lifecycle.ts`、`use-canvas-render-model.ts`、`use-canvas-viewport-controller.ts`、`use-canvas-viewport-transition.ts`、`use-canvas-selection-controller.ts`、`use-canvas-connection-controller.ts`、`use-canvas-node-operations.ts`、`use-canvas-node-editor.ts`、`use-canvas-operation-history.ts`、`use-canvas-generation.ts`、`use-canvas-generation-executor.ts`、`use-canvas-generation-retry.ts`、`use-canvas-active-tasks.ts`、`use-canvas-workspace-tasks.ts`、`use-canvas-keyboard.ts`、`use-canvas-progressive-node-mount.ts`、`use-canvas-project-asset-picker.ts`、`use-canvas-media-tools.ts`、`use-canvas-upload.ts`、`use-canvas-assistant-visibility.ts`、`use-canvas-batch-table.ts`、`use-canvas-batch-references.tsx`、`use-canvas-storyboard.ts`、`use-canvas-style-workflow.ts`、`use-canvas-image-layer-{groups,materials}.ts`、`use-canvas-image-rotation.ts`、`use-canvas-image-wheel-resize.ts`、`use-canvas-generation-batches.ts`、`use-canvas-history.ts`。
  - 视图件：`canvas-project-{top-bar,world-layers,selection-toolbar,status-dialogs,media-dialogs,feedback,context-menu}.tsx`、`canvas-image-collage-dialog.tsx`、`canvas-refresh-shell.tsx`、`canvas-shortcuts-modal.tsx`、`canvas-sync-status.tsx`、`canvas-gesture-render-window.tsx`、`canvas-clipboard.ts`。
  - 执行器：`canvas-image-generation-executor.ts`、`canvas-text-generation-executor.ts`、`canvas-media-generation-executors.ts`、`canvas-generation-executor-types.ts`、`list-mode-generator.ts`。
  - 导入：`canvas-import-save.ts`、`components/{tapnow,libtv,jimeng}-import-dialog.tsx`。
- **依赖**：M1（读写接口）、M3（租约）、M5.1。
- **验收**：拖入图片节点 → 本地持久化 → 刷新恢复；选择/连线/框选/缩放/小地图/撤销重做/快捷键；大文档降级（>720 节点 / >5000 连线只渲染视口内）；路由 `/canvas` 进 Shell，`/canvas/:id` 与 `/canvas/shared/:token` 裸外壳。
- **风险**：`project.tsx` 3,926 行照搬 → 禁止单文件，按上表拆分并通过「单文件行数」检查。

#### M5.3 样式与取件（4–6d）

- 画布 CSS 迁入 `frontend/src/styles/canvas.css`，由 `CanvasShell` 引入：`components/canvas` 保留 19 个（9,532 行）+ `pages/canvas` 2 个（109 行），合计约 9,641 行；只用 `var(--token)`，无裸 hex，最小字号 12px。
- 新增 shadcn 件：`command` / `resizable` / `scroll-area` / `toggle-group`；装后跑 `frontend/scripts/post-shadcn.mjs`。
- C 端画布组件经 `src/ui` 取件，不直连 `admin-ui/*`。

---

### M6 · 分享与公开投影（15–25d）

- **落点**：

| 文件 | 职责 |
| --- | --- |
| `backend/src/canvas/canvas-share.controller.ts` | 分享 CRUD + 公开读取 + 资源代理 |
| `backend/src/canvas/application/share.service.ts` | token 生成 / 哈希 / 密文 / 轮换 / 过期 |
| `backend/src/canvas/infra/public-projection.ts` | 顶层 + 节点 + metadata 白名单清洗、资源 URL 改写 |
| `backend/src/storage/*`（复用） | Range 读取、`Content-Type` 取 `Asset.format` |
| `frontend/src/pages/canvas/shared.tsx` | 公开只读页（沙箱 iframe 渲染 html/svg） |
| `frontend/src/components/canvas/canvas-share-modal.tsx` | 分享面板 |
| `backend/src/admin/*`（`permissions.ts` / `setting-defs.ts`） | 画布设置与权限 |

- **依赖**：M4。
- **验收**：
  - token 32 字节，库中只存 hash + 密文；rotate 后旧链立即失效。
  - 公开读取统一 404。
  - 投影删除 `storageKey/taskId/taskStatus/errorDetails/references`。
  - Range 206/416；`nosniff`；HTML/SVG 强制 `attachment` 或 `text/plain`。
  - 限流：文档 120/min/IP、资源 300/min/IP。
  - CSP 禁 `unsafe-eval`；html/svg 节点沙箱渲染。
- **风险**：公开泄露；白名单 + allow-list + nosniff + CSP 四道。

---

### M7 · 画布生成接入（20–30d）

- **落点**：

| 文件 | 职责 |
| --- | --- |
| `backend/src/capabilities/definitions/canvas_image.ts` / `canvas_text.ts` / `canvas_video.ts` / `canvas_audio.ts` | 4 个能力定义；`params` 声明全部传入键 |
| `backend/src/capabilities/definitions/index.ts` | 加入 `CAPABILITY_PLUGINS` |
| `backend/src/capabilities/capability-plugin.type.ts` | 新增 `surface?: 'product' \| 'canvas'` |
| `backend/src/capabilities/capability.service.ts`（或 `GET /capabilities` 出口） | 默认只返回 `surface === 'product'` |
| `backend/src/capabilities/model-mapping.ts` | 新增 `textIntent` / `audioIntent` |
| `backend/src/common/modality.ts` | `Modality` 扩为 `'text' \| 'image' \| 'video' \| 'audio'` |
| `backend/src/canvas/domain/capability.registry.ts` | 节点类型 → 能力映射（唯一处） |
| `backend/src/canvas/application/generation.service.ts` | 隐藏项目创建、`TaskAdmissionService.admit()` 封装、批次、重试围栏 |
| `backend/src/model/tasks/task-worker.*` / `task-media.*` | 文本 / 音频落盘分支 |
| `backend/src/projects/projects.service.ts` | 列表过滤 `origin='user'` |
| `frontend/src/pages/canvas/use-canvas-generation*.ts` 等 | 提交、轮询、回填、任务面板 |

- **依赖**：M5、既有生成链路。
- **验收**：
  - `GET /capabilities` 不含 `canvas_*`；画布内部 `getCapability()` 可取。
  - 任务 `projectId` 指向 `origin='canvas'` 隐藏项目，C 端项目列表不展示。
  - 四模态回填、失败退款、断点恢复、批次聚合。
  - 文本落 `.txt`（`text/plain; charset=utf-8`）；音频跳过 Jimp 角标分支；`Asset.format` 允许 `text/plain`。
- **风险**：`sanitizeParams` 漏声明会静默丢参数；`Modality` 缺 audio 装配期失败。

### M8 · repair CLI 与运维（5–8d）

- **落点**：`backend/src/canvas/repair/cli.ts`，对应上游 `repair_asset_bytes.go` / `repair_purged_media.go` / `repair_resources.go`。
- **依赖**：M1、M6。
- **验收**：只读扫描可复现；`--apply` 前要求确认；修复写审计日志；不静默删除用户数据。
- **风险**：误删；默认 dry-run。

---

## 5. E 电商车道

### E0 · 契约与数据文件（8–12d）

- **落点**：

| 文件 | 职责 | 上游对照 |
| --- | --- | --- |
| `backend/src/ecommerce/domain/ecom.types.ts` | `Request/Brief/Recommendation/Analysis/Page/CanvasObject/PosterCanvas/Event/Platform` | `ecommerceagent/contract.go` |
| `backend/src/ecommerce/domain/platform-rules.ts` | `Platforms` 表、`commercePlatformNoText`、platform 规格文案 | `contract.go` + `platform_knowledge.go` |
| `backend/src/ecommerce/domain/platform_knowledge.json` | 36 平台（version/boundary/profiles/commonRules/restrictedPhrases/status/source），前后端共用 | `platform_knowledge.json` |
| `backend/src/ecommerce/domain/claim-guard.ts` | `commerceRestrictedPhrase`：NFKC + 标点/不可见符剥离 | `app/ecommerce_claim_guard.go` |
| `backend/src/ecommerce/domain/capability-map.ts` | 场景/页 role → 既有 17 项能力（唯一处） | `app/ecommerce_reference.go` 等 |
| `backend/src/ecommerce/domain/copy-layout.ts` | 五版式文案布局 | `ecommerceagent/layout_safety.go` / `prompts.go` |
| `backend/src/ecommerce/domain/display-slots.ts` | 20 机位槽位 + 详情 20 + 白底 8 + 三视图 | `ecommerceagent/shot_assignments.go` + `web/src/pages/ecommerce/display-slots.ts` |
| `backend/src/ecommerce/domain/scenes.ts` | 6 场景 + 素材位 + 短语组 | `web/src/pages/ecommerce/scenes.ts` |
| `backend/src/ecommerce/domain/prompt-builders.ts` | 提示词构造 | `ecommerceagent/prompt_builders.go` |
| `backend/src/ecommerce/domain/catalog.ts` | 商品目录与 playbook | `ecommercecatalog/*` |
| 前端 `pages/ecommerce/constants/*` | 与后端共用 JSON / 枚举 | 同上 |
| `frontend/src/pages/ecommerce/api.ts`（目录入口之一）| 前端接口层：项目、分析、方向、计划、生成、海报、导出、知识、技能、品类 | `web/src/services/api/ecommerce.ts`(318) / `ecommerce-categories.ts`(14) / `ecommerce-knowledge.ts`(60) / `ecommerce-skills.ts`(36) |
| `frontend/src/lib/api-admin-ecommerce.ts`（新建）| 后台接口层：技能 / 品类 / 知识 / 模型目录 / 阶段模型 / Agent 配置 | 上游同名后台页直接取数，本仓按后台 `lib/api-*.ts` 既有分工落位 |
| `frontend/src/pages/ecommerce/hooks.ts`（目录入口之一）| 会话上下文 hook：当前项目 / 轮次 / 素材引用，跨步骤共享 | `web/src/services/ecommerce-session.ts`(244) |
| `frontend/src/pages/admin/ecommerce/` + 后台图标件 | 后台页面组：管理 / 知识 / 技能 / 品类 / 模型目录 / 阶段模型 / Agent 配置 / 库面板 | `web/src/pages/admin/ecommerce-*.tsx`(8 个，1,144 行) + `ecommerce-model-catalog.ts`(47) + `components/ui/ecommerce-icons.tsx`(299) |

电商支撑文件合计 2,162 行、14 个文件（`pages/ecommerce` 之外：4 个 api + 1 个会话 + 8 个后台页 + 1 个图标件），E0 承担接口层与会话 hook，E5 承担后台页与图标件。

- **依赖**：X2。
- **验收**：类型字段与上游 `contract.go` 逐项对齐（写一张字段对照卡，实施前签字）；36 平台资料齐全；6 场景 + 槽位序列有单测；`commercePlatformNoText` 与 `commerceRestrictedPhrase` 行为用例覆盖全角/零宽/标点混杂；场景映射只指向既有能力。
- **风险**：平台口径漂移 → 单一 JSON + 版本字段 + 来源字段。

### E1 · 商品分析与方向（10–15d）

- **落点**：

| 文件 | 职责 |
| --- | --- |
| `backend/src/ecommerce/application/product-analyzer.service.ts` | 视觉模型 → `Brief`；1 小时签名缓存 |
| `backend/src/ecommerce/application/recommendation.service.ts` | 4 方向 `Recommendation` |
| `backend/src/ecommerce/ecommerce.controller.ts` | `/analyze` `/recommend` `/quote` `/help-write` |
| `backend/src/prisma/schema.prisma` | `EcomProject` / `EcomAnalysis` |
| 前端 `pages/ecommerce/page.tsx` `components/{EcomComposer,DirectionCards,FlowSteps,PlatformBadge}.tsx` `hooks/useAnalyze.ts` | 五步 UI 骨架 |
| 前端 `pages/ecommerce/utils/flow.ts` | `resolveCommerceFlow` |

- **依赖**：E0、`TextToolService`。
- **验收**：EC-01 / EC-02 通过；1–5 张图、描述 ≤4000、平台合法，越界 `42401/42402`；视觉走 `TextToolService`（`billable=false`，写 `ApiCallLog`）；LLM 不可用时 `/ecommerce/status.available=false`，前端切手动能力选择，不 5xx 不白屏。
- **风险**：视觉模型不可用时的降级路径必须显式，不能用模板文案冒充分析。

### E2 · 整套策划与校验（15–20d）

- **落点**：

| 文件 | 职责 |
| --- | --- |
| `backend/src/ecommerce/application/plan-builder.service.ts` | Brief + 方向 + 平台 → 逐页方案（含机位抽取） |
| `backend/src/ecommerce/application/plan-validator.service.ts` | 页数、能力 remote、`modelKey` 由 `CatalogService` 选、`inputRefs` 归属、hidden 参数、禁字、高风险词、计划体积 |
| `backend/src/ecommerce/application/orchestrator.service.ts` | 轮次、会话记忆、同商品续作判定 |
| `backend/src/ecommerce/domain/claim-guard.ts` 消费点 | `42406` |
| `backend/src/prisma/schema.prisma` | `EcomRound` / `EcomPage` |
| 前端 `pages/ecommerce/components/PlanReview.tsx` `hooks/usePlan.ts` `utils/direct-plan.ts` | 审阅页与跳过选方向 |

- **依赖**：E1。
- **验收**：EC-03 方向字段齐全、EC-04 单套 ≤15 页与 `detail_image` 1–10、EC-05 机位不重复、EC-06 `capability` 必须 remote、EC-07 `modelKey` 不得由 LLM 填、EC-08 `inputRefs` 只引本人素材或前序产出（hidden 参数禁止模型填）、EC-09 `ForbidTextOnMain` 时 hero 无文案、EC-10 高风险词 `42406` 且计划 JSON ≤32KB、EC-11 报价 = `QuoteService.quoteCapability` × `outputPlan().length` 求和并展示每页小计、EC-12 续作只认参考图交集。
- **风险**：LLM 编造页/参数 → validator 兜底，任何未通过校验的计划不进入执行。

### E3 · 逐页执行与海报画布（20–28d）

- **落点**：

| 文件 | 职责 |
| --- | --- |
| `backend/src/ecommerce/application/page-executor.service.ts` | 逐页 `createTask`、批次聚合、单页重试、SSE |
| `backend/src/ecommerce/application/poster-composer.service.ts` | `BuildCanvas`；1200 宽拼接；hero 禁字；确定性输出 |
| `backend/src/ecommerce/ecommerce-agent.controller.ts` | `/generate` `/generate/stream` `/poster/*` `/export/:assetId` |
| `backend/src/prisma/schema.prisma` | `EcomCanvasVersion` |
| 前端 `pages/ecommerce/components/{OutputGallery,ResultGallery,PosterCanvasView,SubmissionRequest,TaskQueue}.tsx` | 作品画廊、海报画布、任务队列 |
| 前端 `pages/ecommerce/utils/{export,image-transfer}.ts` `hooks/useGenerateStream.ts` | 导出、转视频、SSE |

- **依赖**：E2；画布未就绪时可用既有产品能力先跑通。
- **验收**：EC-13（每页一任务、`outputPlan` 页拆 N 任务共享 `batchId`、各自账单退款、幂等键 `ecom:<runId>:<pageIndex>:<attempt>`、余额不足整批回滚转 `partial`、单页重试走 `createTask` 重新计费而非 `retryTask`）；PC-01（`PosterCanvas` 同输入逐字节确定、hero 禁字不叠文案）；SSE 事件集对齐上游且断线靠 `GET /runs/:id` 快照恢复；导出长图、单图转视频、导出流 32MB 且仅本人 PNG/JPEG/WebP。
- **风险**：SSE 不能用 `EventSource`（无法带 Authorization），用 `fetch` + `ReadableStream`。

### E4 · 知识库、技能、品类（20–28d）

- **落点**：

| 文件 | 职责 |
| --- | --- |
| `backend/src/ecommerce/application/knowledge.service.ts` | KB01–19 导入、bundle 回执、增量合并 |
| `backend/src/ecommerce/domain/knowledge/**` | 知识正文（按域拆分） |
| `backend/src/ecommerce/application/skill.service.ts` | 技能安装/启停/快照/6h GitHub 检查 |
| `backend/src/ecommerce/application/industry-taxonomy.service.ts` | 26 根行业 + 64292 品类，DB + 关键词 + 规则检索 |
| `backend/src/prisma/schema.prisma` | `EcomKnowledgeSource` / `EcomKnowledgeEntry` / `EcomSkill` / `EcomCategory` |
| 前端 `pages/admin/ecommerce/{page,library,platforms,runs}.tsx` | 后台三标签 + 运行记录 |

- **依赖**：E0。
- **验收**：EC-14a——首启事务内导入并写 `ecommerce_knowledge_bundle_receipt`、同包重启跳过、版本变化只合并缺失行并保留审核/停用、数据与回执同事务；技能显示中文用途/来源/版本/许可且已提交任务保存当次快照；品类只读、无向量库。
- **风险**：知识包与平台资料两处口径 → 统一从 `domain/` 同一份文件读。

### E5 · 后台设置与开关（8–12d）

- **落点**：`backend/src/admin/permissions.ts`（`ecommerce.read/write/knowledge`）、`frontend/src/components/admin/adminNav.ts`、`frontend/src/pages/admin/ecommerce/**`、`backend/src/common/setting-defs.ts`（`ecommerce.*` 六项）。
- **依赖**：E1–E3。
- **验收**：EC-14b——开关关闭时创建/重试/执行全部拦截（`42408`）且历史可看可下载；导出受限（32MB、仅本人 PNG/JPEG/WebP）；模型下拉与创作端一致，未开识图模型置灰。
- **风险**：`SETTING_GROUP_LABELS` 漏登记会出现同名页签。

---

## 6. A Agent 车道

### A1 · 画布 Agent 运行时（35–50d）

- **落点**：后端 100 个 `cloud_agent_*` 源文件（去掉 §1 的 16 个）→ `backend/src/agent/**`，按职责归并：

| 上游文件组 | 本仓落点 |
| --- | --- |
| `cloud_agent_tool_registry.go` / `cloud_agent_tool_bindings.go` / `cloud_agent_tools.go` / `cloud_agent_tools_{canvas,read,mcp,memory,skills}.go` / `cloud_agent_tool_{error_class,repair}` | `agent/tool-registry.ts` + `agent/tools/{canvas,read,mcp,memory,skill,generation}.ts`；装配期 schema ↔ handler 断言 |
| `cloud_agent_approval_*.go` / `cloud_agent_action_contract.go` | `agent/approval.service.ts` |
| `cloud_agent_step_hash.go` / `cloud_agent_undo.go` / `cloud_agent_mutation.go` | `agent/step-hash.service.ts` / `agent/undo.service.ts` |
| `cloud_agent_runtime*.go` / `cloud_agent_pi_*.go` / `cloud_agent_stream.go` / `cloud_agent_canvas_events.go` | `agent/orchestrator.service.ts` + SSE |
| `cloud_agent_memory_*.go` | `agent/tools/memory.ts` + 长期记忆文档 |
| `cloud_agent_skill_*.go` | `agent/tools/skill.ts` |
| `cloud_agent_media_*.go` / `cloud_agent_vision.go` / `cloud_agent_prepared_media.go` | `agent/tools/generation.ts` + 媒体审批 |
| `cloud_agent_context_{budget,compaction,frame}.go` / `cloud_agent_working_context.go` / `cloud_agent_lessons.go` | 上下文预算与压缩 |
| `cloud_agent_batch_table.go` / `cloud_agent_storyboard.go` / `cloud_agent_layout.go` / `cloud_agent_board.go` | 画布结构工具 |
| `cloud_agent_{conversations,history,continuation,interjection,plan,policy,preflight,quota,profile}.go` | 会话、计划、策略 |
| `cloud_agent_{stuck,recovery,output_recovery,empty_output,task_facts}.go` | 卡住检测与恢复 |
| `cloud_agent_{model_selection,channels}.go` | 模型选择 |

- 前端：`components/canvas/canvas-cloud-agent-*`（9 个 `.tsx` + 2 个 `.ts` + 1 个 css）+ `canvas-agent-*.tsx`（6）+ `lib/canvas/agent-*`（23）+ `lib/canvas/cloud-agent-*`（5）+ `lib/canvas/canvas-agent-camera-follow.ts` + `pages/canvas/use-canvas-assistant-visibility.ts`；另有 `art-critique/*` 2 个弹窗随节点渲染走 M5.2。
- **依赖**：M3、M4、M5。
- **验收**：CA-01 只读模式写工具不可用；CA-02 审批卡展示目标节点 / 类型 / 修改字段 / 连线两端；CA-03 快照哈希不匹配拒绝并要求重读；CA-04 生成走 `TaskAdmissionService.admit()`，预算/配额校验不绕过；CA-05 工具 schema ↔ handler 缺绑定则启动失败。另测：白名单外（shell / 文件 / 任意 HTTP / 删除）不可用。
- **风险**：模型编造参数 → 服务端 `PlanValidator` 兜底；权限检查不能只在前端。

### A2 · 电商 × 画布桥梁（8–12d）

- **落点**：
  - `backend/src/ecommerce/application/materialize.service.ts`（电商套图 → `create_canvas` + N `create_node` + 连线，走 `/operations`）
  - `backend/src/canvas/application/operations.service.ts` 的 `TrustedServerMutation` 分支
  - 节点元数据 `metadata.sourceEcomRunId` / `sourcePageIndex`
  - 前端 `pages/ecommerce/components/PosterCanvasView.tsx`「在画布中继续编辑」、`pages/canvas` 的「采用为电商素材」
- **依赖**：A1、E3、M5。
- **验收**：PC-02 海报画布不写 `CanvasProject`，只有「在画布中继续编辑」才物化；PC-03 物化可追溯（`metadata.sourceEcomRunId` / `sourcePageIndex`）；PC-04 采纳只登记引用、不复制文件、不覆盖用户在无限画布上的既有改动；物化不污染顶层白名单，只新增节点不改已有节点，且走 revision CAS。
- **风险**：双重写入口 → 桥梁也必须走 `/operations`，禁止直接改 `payload`。

---

## 7. 验收矩阵

| 域 | 必测 | 归属 |
| --- | --- | --- |
| 契约 | 退役迁移幂等 / SnapshotHash 忽略项 / digest 忽略 editProofs / diff 叶子基线 | M2 |
| 写入 | 首建 / 重放 / 摘要冲突 / 基线冲突 / 级联 / 端点 / CAS / owner 隔离 / 5MiB body | M1 |
| 租约 | 获取 / 续期 / 过期 / 抢占 / authored 保护 / 非 authored 放行 | M3 |
| 引擎 | 各簇纯函数用例 / 5 个不变量 / 大文档降级 | M5.1 |
| 界面 | 拖拽 / 缩放 / 框选 / 连线 / 撤销 / 快捷键 / 刷新恢复 | M5.2 |
| 协作 | 多标签 presence / 重连 / invalidate / 64 会话 / 80 条每秒 / 心跳复核 | M4 |
| 历史 | 5 分钟节流 / 20 条 / 回滚新增 revision / 资源保护 | M4 |
| 分享 | 轮换 / 过期 / 清洗 / Range / XSS / 限流 | M6 |
| 生成 | 四模态回填 / 退款 / 断点 / 批次 / `surface` 过滤 / 隐藏项目 / 文本音频落盘 | M7 |
| 电商 | EC-01…EC-14b | E1–E5 |
| Agent | CA-01…CA-05 | A1 |
| 桥梁 | PC-01…PC-04 | E3、A2 |

**不做**：用单元测试自评代替真实模型会话与真实浏览器验收。

---

## 8. 排期视图

```text
周 1-4    X1 X2 X3 X4 X5 | M0 开工 | M2 | E0
周 5-10   M0 收尾 M1 | E1 E2
周 11-20  M1 M3 M5.1 M5.2 M5.3 | E3 E4 E5
周 21-30  M4 M6 M7 M8 | A1 前半
周 31-38  A1 后半 A2 | 生产化 e2e
周 39-44  压测 / 安全 / 灰度 / 回滚
```

单人累计按各任务区间求和约 292.5–429.5 人日（59–86 周，按每周 5 人日）；5–6 人并行按上表关键路径约 44 周（10 个月，瓶颈在 M0 → M1 → M5 与 A1）。E 车道只依赖 M0 与既有生成 / 文本链路，可与 M1–M5 并行；A1 必须等 M3 / M4。

---

## 9. 跨车道约定

1. **契约先行**：跨端改动先改 X1 产物与 `docs/api-contract.md`，前后端再并行。
2. **单一事实源**：能力只在 `capabilities/definitions/`；节点映射只在 `canvas/domain/capability.registry.ts`；场景映射只在 `ecommerce/domain/capability-map.ts`；平台资料只有一份 JSON。
3. **写入口唯一**：画布只有 `PATCH /operations`；服务端受信任写回（Agent / 物化）也必须走它并校验 revision CAS。
4. **不建平行表**：Agent 复用 `AgentSession/Run/Step`；海报画布不落画布表。
5. **范围守卫**：§1 的排除文件不搬，CI 检查文件名。
6. **文档同批**：每个里程碑完成时同批更新 `CLAUDE.md` 数量口径、`docs/testing.md` 覆盖矩阵、`docs/README.md` 索引。