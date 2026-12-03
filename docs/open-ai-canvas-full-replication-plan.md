# open-ai-canvas 画布与电商 Agent · 完整复刻方案

状态：方案设计，未实施。最后更新 2026-12-03。

**范围已确认（2026-12-03）**：① 不含短剧 / 世界引擎 / Live2D / Previs / 时间线剪辑 等非本需求域；② 画布按全量里程碑复刻，不做「最小画布」裁剪。

本文是画布与电商 Agent 的唯一设计事实源：架构、数据模型、接口、协议算法、后台配置、验收口径都在此维护。逐文件开发工单见 [`open-ai-canvas-replication-tasks.md`](open-ai-canvas-replication-tasks.md)。

上游：`open-ai-canvas`（影策，MIT，Copyright (c) 2026 ddcat and Open AI Canvas contributors）。完整复刻口径 = **功能对齐、数据契约对齐、交互对齐**；技术栈改写为本仓 NestJS / Prisma / React / shadcn。
不复刻的部分显式列在 §13，不靠「以后再补」含糊过去。

---

## 1. 口径：什么叫「完整复刻」

| 维度 | 复刻要求 | 允许的改写 |
| --- | --- | --- |
| 功能 | 上游画布与电商 Agent 的全部用户可见功能对齐：节点类型、连线、框选、缩放、小地图、撤销重做、批量表、分镜、生成回填、历史、分享、协作、Agent 工具、电商五步流程、方向/方案/出图、导出、平台知识 | 不减少功能；可删除上游已标记死代码 |
| 数据 | `CanvasNodeType` 枚举、`CanvasNodeMetadata` 字段、operations 契约、`PosterCanvas`、电商 `Brief/Direction/Page` 结构对齐 | 持久化落 Prisma；JSON 用 `String @db.Text` |
| 交互 | 左侧作品 / 右侧创作、场景联动、描述短语、逐页审阅、单张改造、Agent 审批 | UI 由上游旧组件替换为 shadcn，**不改交互语义** |
| 技术栈 | — | Go→NestJS、GORM→Prisma、React Query→自持 fetch、旧组件库→shadcn、Fabric→DOM+SVG、SQLite→PostgreSQL |
| 非目标 | 上游短剧 / 世界引擎 / Live2D / Previs 等非本需求域 | 显式排除，见 §13 |

**硬前置**：上游画布是 PostgreSQL + Redis 形态。本仓当前是 SQLite 开发库 + Postgres 生产库双轨（`schema.prisma` 为 Postgres 源，`schema.sqlite.prisma` 由脚本派生）。完整复刻必须先完成 §12 的 **M0 基础设施**（开发/测试库切 Postgres、Redis 成为生产硬依赖、备份与测试库改造）。
**不在 SQLite 上做画布**：revision CAS、行锁、WS 房间、分享都建立在 Postgres/Redis 语义上，SQLite 版只能得出一个必须整体重写的分支。

---

## 2. 上游实测规模

以下数字为 2026-12-03 在 `open-ai-canvas` 工作区实测（`find` + `wc -l`，不含 `src-*` 镜像目录），用于排期与工作量判断，不是估计值。

| 子系统 | 文件 | 行数 | 说明 |
| --- | --- | --- | --- |
| 画布后端 `backend/internal/canvas/**` | 23 个 `.go`（另 15 个测试） | 6,156（测试 2,916） | operations、canonical、realtime、lease、history、share、repair、capability、layout、contract 生成 |
| 画布后端测试 | 15 个测试文件 / 79 个 `Test*` | 2,916 | 全部集中在 `internal/canvas` 包内 |
| 画布前端引擎 `web/src/lib/canvas/**` | 253 个 `.ts/.tsx`（含 46 个 `previs/`、3 个测试；抽掉排除项后 201 = 198 源 + 3 测试） | 33,628 | 文档、空间索引、连线、布局、渲染预算、同步 rebase、生成、媒体、绘图、分镜、导入、Agent 前端 |
| 画布前端组件 `web/src/components/canvas/**` | 210 个 `.ts/.tsx` + 24 个 `.css` | 60,211 | 节点、工具栏、面板、对话框、工作区 |
| 画布前端页面 `web/src/pages/canvas/**` | 60 个文件（58 个 `.ts/.tsx` + 2 个 `.css`） | 22,186 | `project.tsx` 单文件 3,926 行 + 55 个 hook/子页/导入对话框 |
| 电商后端 `app/ecommerce*.go` + `internal/ecommerceagent` | 64 个源文件（43 + 21，另含测试） | 13,054 | 路由、契约、平台知识、策划、方向、审阅、会话记忆、知识库、技能、品类、创意推荐 |
| 电商后端辅助包 | 9 | — | `ecommercecatalog`(2) / `ecommerceknowledge`(1) / `ecommerceskills`(6) |
| 电商前端 `web/src/pages/ecommerce/**` | 71 个文件（58 个 `.ts/.tsx` + 13 个 `.css`） | 23,788（`.ts/.tsx` 11,619） | 五步流程、场景、方向卡、策划、作品、海报画布、导出 |
| 画布 Agent `app/cloud_agent_*.go` | 116 | 36,762 | 工具注册、审批、快照哈希、撤销、记忆、技能、MCP、视觉、媒体批次 |

按 §1 的排除口径，需要移植的子集（数量按 `.ts/.tsx` 计，不含 `.css`）：

| 目录 | 纳入 | 排除 |
| --- | --- | --- |
| `web/src/lib/canvas` | 201 个（含 3 个测试） | 52：`previs/**` 46 个 + `canvas-short-drama.ts` / `drama-canvas-projection.ts` / `drama-previs.ts` / `image-to-previs-agent.ts` / `cinematic-video-tools.ts` / `live2d-core-adapter.ts` |
| `web/src/components/canvas` | 179 个 `.ts/.tsx`（另 19 个 css 保留；上游 210 个 `.ts/.tsx` + 24 个 css） | 31：`previs/**` 的 27 个 `.ts/.tsx` + `canvas-drama-*`(2) / `canvas-short-drama-entry.tsx` / `live2d-avatar.tsx`；css 排除 `previs/**` 4 个 + `canvas-short-drama-entry.css` |
| `web/src/pages/canvas` | 55 个（另 2 个 css 保留） | 3：`use-canvas-drama.ts` / `use-canvas-previs.ts` / `use-canvas-short-drama.ts` |
| `app/cloud_agent_*.go` | 100 个源文件（另含测试） | 16：`cloud_agent_drama*`(10) / `cloud_agent_previs*`(6) |

**四类边界判定（按真实 import 关系，不按文件名）**：

1. **角色库整体保留**。`canvas-character-reference.ts`、`character-outfits.ts`、`character-media-library.tsx`、`character-outfit-bar.tsx`、`official-character-generation.ts`、`canvas-character-{library,reference}-modal.tsx`、`canvas-character-reference-node.tsx` 被 `canvas-resource-references` / `asset-picker-modal` / `canvas-node-generation` 等核心文件依赖，属于通用「角色一致性」能力，不是短剧专属。
2. **`canvas-short-drama.ts` 需要拆**。它不是纯短剧模块：`createShortDramaPipeline` 被 `canvas-workflow-builder` / `canvas-storyboard-operations` 当通用「三段式工作流模板」使用。实施时把它拆为 `canvas-workflow-template.ts`（保留 `createShortDramaPipeline`，改名 `createStyleStoryScriptPipeline`）+ 短剧进度/引导函数（排除）。
3. **`image-to-previs-agent.ts` 需要拆**。其中 `modelSupportsImageInspection` / `selectImageInspectionModel` 是「模型是否支持读图」的通用判定，被 Agent 面板与节点文本检测依赖；只有 `buildImageToPrevisAgentPrompt` / `buildImageToPrevisDisplayText` / `IMAGE_TO_PREVIS_AGENT_INSTRUCTION` 属于 Previs。实施时拆为 `image-inspection-model.ts`（保留）+ Previs 提示词（排除）。
4. **`cinematic-video-tools.ts` 是死模块**（零入边），直接不搬；`drama-previs.ts` 只被排除的两个 hook 引用，随它们一起排除。

排除清单逐文件列在任务书 §1，避免实施时「漏搬一个又补回来」导致范围漂移。

**测试基线**：上游 `web/src` 下共 16 个前端测试文件（`lib/canvas` 3 个、`lib/drama` 8 个、`lib` 其他 3 个、`pages` 2 个）；后端 `internal/canvas` 包 15 个测试文件、79 个 `Test*` 函数。移植以这 79 个 Go 用例 + `lib/canvas` 3 个前端测试为起点，其余由本仓补；`lib/drama` 的 8 个随短剧域一并排除。

**结论**：这是两个大型子系统。5–6 人团队 10 个月量级，单人 59–86 周（见 §12 逐项工期）。里程碑按此排，不做「两周上线」的承诺。

---

## 3. 上游结构（复刻地图）

### 3.1 画布后端：23 个 Go 文件

| 上游文件 | 职责 | 本仓落点 |
| --- | --- | --- |
| `operations.go` | 操作应用、文档 diff、叶子基线、字段写入 | `backend/src/canvas/application/operations.service.ts` + `domain/operations.apply.ts` |
| `document/canonical.go` | 退役节点迁移、`SnapshotHash`、`CanvasOperationsDigest` | `backend/src/canvas/domain/canonical.ts` |
| `user_data.go` / `user_data_page.go` | 文档读写与分页 | `application/document.service.ts` |
| `user_asset_document.go` / `user_asset_client_payload.go` | 资源引用收集与客户端载荷清洗 | `application/media-reference.service.ts` |
| `canvas_asset_guard.go` | 删除素材前的引用保护 | 同上 |
| `edit_leases.go` | 编辑租约 | `application/edit-lease.service.ts` |
| `realtime.go` / `realtime_devices.go` | 房间、presence、设备号 1..64 | `infra/realtime-hub.ts` + `infra/ws-ticket.service.ts` |
| `canvas_history.go` | 快照与历史 | `application/snapshot.service.ts` |
| `canvas_share.go` | 分享与公开投影 | `application/share.service.ts` + `infra/public-projection.ts` |
| `capability/{builtin,descriptor,registry}.go` | 节点能力注册表 | `domain/capability.registry.ts` |
| `layout/layout.go` | 自动布局 | `domain/layout.ts` |
| `contract/{typescript.go,generation.go,generate/main.go}` | 从 Go 生成 TS 契约 | `scripts/gen-canvas-contract.ts`（契约先行，见 X1） |
| `host.go` | 宿主注入（存储、鉴权、时钟） | `infra/canvas.repository.ts` |
| `repair_asset_bytes.go` / `repair_purged_media.go` / `repair_resources.go` | 三类修复 CLI | `backend/src/canvas/repair/cli.ts` |

### 3.2 画布前端引擎：`lib/canvas` 198 源文件 + 3 测试（共 201）

上游按「一个文件一个纯职责」切分，复刻时保持同名同职责，便于逐文件对照。逐文件职责见任务书 M5.1；下表只给簇名与文件数，用于判断工作量分布。

| 簇 | 文件数 | 复刻要点 |
| --- | --- | --- |
| 文档与操作 | 10 | 文档模型、快照、rebase、revision 持久化 |
| 视口与渲染 | 11 | cell 1024、预算 720/5000、LOD 0.23/0.27 |
| 布局与连线 | 9 | 连线约束、命中、Frame、吸附 |
| 节点与编辑 | 21 | 选择、复制、层级、尺寸、引用槽位、任务状态、情绪 |
| 生成 | 11 | 提交、批次、回填、重试、契约 |
| 媒体与图像 | 19 | 版本、预览、下载、图层、旋转、人脸、产出模型 |
| 视频 | 13 | 帧、分段、合并、重做 |
| 绘图 | 5 | tldraw / Excalidraw 双引擎文档模型 |
| 分镜与批量表 | 18 | 虚拟行窗口、分镜物化、章节 |
| 导入导出与上传 | 5 | TapNow / LibTV / 即梦导入、导出 |
| 素材与样式 | 10 | 素材托盘、风格系统、运镜词库 |
| 文本与富文本 | 7 | 富文本、@ 引用、三方合并 |
| 图像编辑 | 4 | 裁剪、遮罩、局部重绘 |
| 注册表 | 14 | 节点与工具注册（含 13 内建节点 traits） |
| Agent 前端 | 29 | 随 A1 交付 |
| 角色库 | 2 | 角色一致性引用、官方角色适配（通用能力，非短剧专属） |
| 其他 | 10 | 上下文、工作流、任务轮询、项目资产关联 |

合计 198 个源文件 + 3 个测试（`canvas-node-prompt.test.ts` / `canvas-video-enhance.test.ts` / `agent-context-budget.test.ts`）。

**不变量必须保留**（上游宿主与测试依赖）：`data-canvas-world-layer` 属性、`--canvas-live-scale` 变量、4 个 `canvas:*` CustomEvent（`node-panel-layout` / `viewport-preview` / `graphics-viewport-preview` / `selection-preview`）与 `canvas:task-created` / `canvas:task-cancelled`、空间索引 cell 1024、渲染预算 `CANVAS_MAX_RENDERED_NODES=720` / `CANVAS_MAX_RENDERED_CONNECTIONS=5000`、LOD 阈值 0.23 / 0.27。改名会让移植代码「看起来能跑」但大文档下静默退回全量渲染。

### 3.3 节点类型：13 内建 + 5 退役迁移 + 插件节点

**内建 13 种**（上游 `web/src/types/canvas.ts` 的 `CanvasNodeType`）：`image` / `text` / `drawing` / `script` / `skill` / `config` / `video` / `audio` / `frame` / `panorama` / `colorgrade` / `media-conversion` / `batch-table`。
另有插件运行时节点：持久化在同一个 `type` 字段，前端按注册表渲染。

**退役 5 种**（`document/canonical.go`）：`markdown` / `html` / `svg` / `chart` / `compare` 已不再渲染，**保存时在服务端无条件迁移为 `text`**：

| 退役类型 | 迁移规则 |
| --- | --- |
| `markdown` | `metadata.textFormat = 'markdown'`，`type → 'text'` |
| `html` / `svg` / `chart` | `metadata.textFormat = 'plain'`；`chart` 额外删除 `metadata.chartKind` |
| `compare` | 空 content 时从入边生成「对比参考」文本（入边节点标题 + `@[node:<id>]`），再迁移为 `text` |

迁移是幂等纯函数：无退役节点时原样返回、不重编码（`changed=false`）；迁移后删除 `remoteContentHash`（浏览器缓存确认字段，不是服务端内容哈希）。**必须复刻这层迁移**，否则老画布打开表现为「数据里有节点、界面上不显示」。

**两个与 Agent 强相关的纯函数契约**（同文件）：

- `SnapshotHash(doc)`：Agent 变更 / 撤销的哈希口径。排除 `id / viewport / updatedAt / revision / createdAt`；空的 `title / projectId` 忽略；`nodes` 逐个去掉 `createdAt / updatedAt`；缺失的 `nodes / connections` 归一为 `[]`；**未知业务字段仍参与哈希**——这是「哈希不匹配就拒绝写入」的基础。
- `CanvasOperationsDigest(req)`：写请求幂等摘要，`editProofs` 不参与（租约是瞬时的，重放时可能已过期）。

节点定义契约（上游 `node-registry/node-definition.ts`）整体复刻：

```ts
type CanvasNodeDefinition = {
  type; label; listLabel?; icon; defaultTitle;
  defaultSize; defaultMetadata?; minSize;
  keepAspectRatio?: (n) => boolean;
  showInCreateMenu: boolean;
  resourceKind?: (n) => CanvasResourceKind | null;   // 作为 @ 引用的素材类型
  generationMode?: (n) => CanvasGenerationMode | null;
  showOutputConnection?: boolean;
  acceptsInputKind?: CanvasNodeInputKind | CanvasNodeInputKind[];
  maxInputCount?: number;
  inputKind?: CanvasNodeInputKind;
  plugin?: { pluginId; renderer; schema };
};
```

### 3.4 电商后端：64 个源文件（`app/ecommerce*.go` 43 + `internal/ecommerceagent` 21）

| 上游 | 职责 | 本仓落点 |
| --- | --- | --- |
| `app/ecommerce.go` | 项目 CRUD、导出、功能准入 | `ecommerce/ecommerce.controller.ts` + `application/orchestrator.service.ts` |
| `app/ecommerce_agent.go` | `/agent/*`、`/canvas/*`、`/task/*` 路由 | `ecommerce/ecommerce-agent.controller.ts` |
| `app/ecommerce_agent_{provider,setting,workbench}.go` | 模型选择、开关、工作台配置 | `application/orchestrator.service.ts` + 后台设置 |
| `internal/ecommerceagent/contract.go` | `Request/Brief/Recommendation/Page/PosterCanvas/Platform` 全量类型 + `Platforms` 表 | `ecommerce/domain/ecom.types.ts` + `platform-rules.ts` |
| `internal/ecommerceagent/platform_knowledge.json` | 平台知识（36 平台 + 边界 + 高风险词 + 版本） | `domain/platform_knowledge.json`（单一 JSON，前后端共用） |
| `charge.go` | Agent 内部计费口径 | 复用 `QuoteService`，不另建 |
| `design_playbook.go` / `detail_knowledge.go` / `creative_knowledge.go` / `marketing_knowledge.go` | 策划知识 | `application/plan-builder.service.ts` + `domain/knowledge/*.ts` |
| `fast_directions.go` / `style_recommendation.go` / `style_library.go` / `style_repair` | 4 方向与风格 | `application/recommendation.service.ts` |
| `image_ratio.go` / `shot_assignments.go` / `layout_safety.go` | 比例、机位、版式安全 | `domain/copy-layout.ts` + `domain/display-slots.ts` |
| `prompt_builders.go` / `prompts.go` / `selling_kits.go` | 提示词构造、卖点 | `domain/prompt-builders.ts` |
| `product_design.go` / `industry_design.go` / `human_casting.go` / `premium_override.go` | 商品设计、行业、人物、溢价改写 | `application/product-analyzer.service.ts` |
| `app/ecommerce_{creative,creative_context,design_variation,direction_planning,directions_recovery}.go` | 方向与创意 | `application/{recommendation,creative}.service.ts` |
| `app/ecommerce_conversation_memory.go` / `ecommerce_rounds.go` | 会话记忆、轮次 | `application/product-memory.service.ts` + `EcomRound` |
| `app/ecommerce_{knowledge,knowledge_bundle,knowledge_bootstrap,knowledge_import,knowledge_domain_kb01..kb10}.go` + `internal/ecommerceknowledge/bundle.go` | 知识库与离线包 | `application/knowledge.service.ts` + `domain/knowledge/` |
| `app/ecommerce_{managed_skills,skill_context,skill_curated,skill_install}.go` + `internal/ecommerceskills/*` | 创作 Skills | `application/skill.service.ts` |
| `app/ecommerce_industry_taxonomy.go` | 26 根行业 + 64292 节点品类字典 | `application/industry-taxonomy.service.ts` + `prisma/EcomCategory` |
| `app/ecommerce_platform_rules*.go` / `ecommerce_visual_knowledge.go` | 平台规则、视觉知识 | `domain/platform-rules.ts` |
| `app/ecommerce_claim_guard.go` | 高风险宣传词检查 | `domain/claim-guard.ts` |
| `app/ecommerce_detail_review.go` | 详情审阅 | `application/plan-validator.service.ts` |
| `app/ecommerce_planning_batches.go` / `ecommerce_reference.go` / `ecommerce_json.go` / `ecommerce_download.go` / `ecommerce_style_choice.go` | 批次、参考、JSON、下载、风格选择 | 同名职责，见任务书 E 车道 |
| `internal/ecommercecatalog/*` | 商品目录与 playbook | `domain/catalog.ts` |

### 3.5 电商前端：58 个 `.ts/.tsx`（另有 13 个 css）

| 上游文件 | 复刻职责 | 本仓落点 |
| --- | --- | --- |
| `flow.ts` | 五步流程折算 `resolveCommerceFlow` | `pages/ecommerce/utils/flow.ts` |
| `flow-steps.tsx` | 步骤条 | `pages/ecommerce/components/FlowSteps.tsx` |
| `scenes.ts` | 6 类场景 + 素材位 + 短语组 | `pages/ecommerce/constants/scenes.ts` |
| `art-direction.ts` / `display-slots.ts` | 20 机位槽位、详情/白底/三视图序列 | `constants/display-slots.ts` |
| `planner.ts`（602 行） | 策划：Brief + 方向 + 平台 → 逐页方案 | 前端只做展示；规则在服务端 `plan-builder` |
| `direct-plan.ts` | 跳过选方向直出方案 | `utils/direct-plan.ts` |
| `platform-knowledge.ts` / `platform-style.ts` | 平台知识注入、主图禁字判定 | `utils/platform-rules.ts`（与后端共用 JSON） |
| `copy-layout.ts` / `consumer-copy.ts` | 文案版式、消费者文案 | `utils/copy-layout.ts` |
| `output-gallery.tsx`（379 行） / `result-gallery.tsx`（446） | 作品批次画廊 | `components/OutputGallery.tsx` |
| `result-image.tsx` / `result-canvas.tsx`（875） | 结果图、旧海报画布 | `components/PosterCanvasView.tsx` |
| `project-history.tsx` / `compact-history.tsx` / `continuation.ts` | 同商品续作、项目历史 | `components/ProjectHistory.tsx` + `utils/continuation.ts` |
| `model-catalog.ts` / `model-picker.tsx` / `model-context.ts` | 模型选择 | `components/ModelPicker.tsx` |
| `export.ts` / `image-transfer.ts` | 导出、单图转视频 | `utils/export.ts` |
| `reference-uploader.tsx` / `reference-mode-panel.tsx` / `reference-plan.ts` / `long-reference-media.ts` | 参考图上传与模式 | `components/ReferenceUploader.tsx` |
| `style-picker.tsx` / `skill-picker.tsx` / `market-picker.tsx` / `marketing-material-picker.tsx` | 风格 / 技能 / 平台 / 物料选择 | `components/` 同名重画 |
| `direction-cards.tsx` / `generation-confirmation.tsx` / `planning-activity.tsx` / `fact-review.tsx` | 方向卡、确认、进度、事实审阅 | `components/` 同名重画 |
| `task-queue.tsx` / `submitted-request.tsx` / `agent-feed.tsx` | 任务队列、提交记录、Agent 流 | `components/` 同名重画 |
| `catalog.ts` / `creative-controls.ts` / `creation-options.tsx` / `quality.ts` / `output-size.ts` / `type-config.ts` / `workflow.ts` / `conversation-context.ts` / `human-photography.ts` / `marketing-materials.ts` / `canvas-arrange*.ts` / `canvas-layout.ts` / `canvas-snap.ts` / `use-result-node-drag.ts` / `admin-models.ts` | 选项、版式、画布排布辅助 | 后端规则优先；前端保留展示与交互 |
| `index.tsx`（2,810 行） | 页面编排 | **必须拆成 5–7 个 hook**，禁止照搬单文件 |

---

## 4. 目标架构

```text
backend/src/
├── canvas/
│   ├── canvas.module.ts
│   ├── canvas-projects.controller.ts        # 列表 / 读取 / 删除
│   ├── canvas-operations.controller.ts      # 唯一写入口
│   ├── canvas-lease.controller.ts
│   ├── canvas-history.controller.ts
│   ├── canvas-share.controller.ts           # 分享 CRUD + 公开读取/资源代理
│   ├── canvas-realtime.ts                   # 原生 ws 挂载与握手
│   ├── application/{operations,mutation-receipt,document,edit-lease,snapshot,share,realtime-hub,media-reference}.service.ts
│   ├── domain/{canvas.types,operations.contract,operations.apply,canonical,capability.registry,layout,generation.contract,errors}.ts
│   ├── infra/{canvas.repository,canvas-mutex,redis-hub,ws-ticket,public-projection}.ts
│   └── repair/cli.ts
├── redis/{redis.module,redis.service,redis.types}.ts
├── ecommerce/
│   ├── ecommerce.module.ts
│   ├── ecommerce.controller.ts
│   ├── ecommerce-agent.controller.ts
│   ├── application/{orchestrator,product-analyzer,recommendation,plan-builder,plan-validator,page-executor,poster-composer,product-memory,knowledge,skill,industry-taxonomy,claim-guard}.service.ts
│   ├── domain/{ecom.types,platform-rules,platform_knowledge.json,capability-map,copy-layout,display-slots,claim-guard,prompt-builders,catalog}.ts
│   └── infra/ecom.repository.ts
├── agent/
│   ├── agent.module.ts
│   ├── orchestrator.service.ts
│   ├── tool-registry.ts                     # 装配期 schema ↔ handler 完整性断言
│   ├── tools/{canvas,generation,memory,mcp,skill}.ts
│   └── approval.service.ts / step-hash.service.ts / undo.service.ts
frontend/src/
├── lib/canvas/**                            # 198 源文件引擎整体移植（纯逻辑优先）
├── services/canvas/{api,sync,realtime,generation,local-store}.ts
├── stores/canvas/{use-canvas-store,use-canvas-ui-store,use-canvas-history-store,use-canvas-theme-store}.ts
├── components/canvas/**                     # 179 组件 → shadcn 重画
├── pages/canvas/{index,project,shared}.tsx
├── pages/ecommerce/**                       # 58 源文件 + 13 css → 8 入口约定重构
└── pages/admin/{canvas,ecommerce}/**
```

**前端目录偏差（显式）**：画布域使用 `lib / services / stores / pages` 四层，与其他域 `pages/<域>` 约定不同。同批更新 `docs/design/standards/frontend-module-conventions.md` 登记该例外，并在模块导入测试里放行画布域。

`CanvasModule` 注册在 `AppModule.imports` 中 `GenerateModule` 之后、`ProxyModule` 之前；`ProxyModule` 是 catch-all 中转，必须最后，否则画布路由会被抢走。

---

## 5. 数据模型

### 5.1 画布 7 张表

PostgreSQL + Prisma。所有表带 `ownerId`，所有查询必须带 `ownerId` 条件。`payload` 用 `String @db.Text`，不引入 `Json`（本仓读写路径与迁移脚本都按字符串处理，混用会让 `Prisma.JsonValue` 与字符串解析来回转换）。

```prisma
model CanvasProject {
  id        String   @id @default(cuid())
  ownerId   String
  projectId String?
  title     String   @default("")
  payload   String   @db.Text
  revision  BigInt   @default(1)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  owner User @relation(fields: [ownerId], references: [id])

  @@index([ownerId, updatedAt])
  @@index([ownerId, projectId, updatedAt])
}

model CanvasMutationReceipt {
  id            String   @id @default(cuid())
  ownerId       String
  canvasId      String
  mutationId    String
  payloadDigest String
  resultJson    String   @db.Text
  revision      BigInt
  createdAt     DateTime @default(now())

  @@unique([ownerId, canvasId, mutationId])
  @@index([createdAt])
}

model CanvasEditLease {
  ownerId   String
  canvasId  String
  nodeId    String
  sessionId String
  token     String
  expiresAt DateTime

  @@id([ownerId, canvasId, nodeId])
  @@index([expiresAt])
}

model CanvasSnapshot {
  id               String   @id @default(cuid())
  canvasId         String
  ownerId          String
  revision         BigInt
  title            String   @default("")
  nodeCount        Int      @default(0)
  connectionCount  Int      @default(0)
  payloadBytes     Int      @default(0)
  payload          String   @db.Text
  reason           String   @default("automatic")   # automatic | before_restore | before_resource_repair
  contentUpdatedAt DateTime
  createdAt        DateTime @default(now())

  resources CanvasSnapshotResource[]

  @@unique([canvasId, revision])
  @@index([canvasId, createdAt])
}

model CanvasSnapshotResource {
  snapshotId String
  assetId    String

  @@id([snapshotId, assetId])
  @@index([assetId])

  snapshot CanvasSnapshot @relation(fields: [snapshotId], references: [id], onDelete: Cascade)
  asset    Asset          @relation(fields: [assetId], references: [id], onDelete: Restrict)
}

model CanvasShare {
  id          String    @id @default(cuid())
  ownerId     String
  canvasId    String
  tokenHash   String    @unique
  tokenCipher String    @db.Text
  enabled     Boolean   @default(false)
  expiresAt   DateTime?
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  @@unique([ownerId, canvasId])
  @@index([expiresAt])
}

model CanvasUnitLink {
  id        String   @id @default(cuid())
  ownerId   String
  projectId String
  canvasId  String
  unitId    String
  role      String   @default("")
  createdAt DateTime @default(now())

  @@unique([projectId, canvasId, unitId])
  @@index([ownerId, canvasId])
  @@index([projectId, unitId])
}
```

反向关系必须补，否则 Prisma schema 校验不通过：`User.canvases CanvasProject[]`、`Asset.snapshotResources CanvasSnapshotResource[]`。

约定：

- `payload` 顶层白名单：`title` / `projectId` / `chatSessions` / `activeChatId` / `starterMode` / `appearance` / `backgroundMode` / `showImageInfo` / `previsScenes` / `timeline`。`id` / `revision` / `createdAt` / `updatedAt` 由服务端写，客户端不可信。
- 节点必须有 `id`、`type`；连线字段是 `id` / `fromNodeId` / `toNodeId`。`payload` ≤ 4 MiB（写入口），请求体上限 5 MiB。
- 行的 `title` / `projectId` / `revision` / 时间戳是权威值，读取时覆盖 `payload` 内同名值。
- `CanvasSnapshotResource.asset` 必须是 `Asset`（上游是 `Resource`）。删除素材前必须检查快照引用。
- 画布删除：同一 `canvasId` 的 `CanvasMutationReceipt` / `CanvasEditLease` / `CanvasSnapshot` / `CanvasSnapshotResource` / `CanvasShare` / `CanvasUnitLink` 一并删除；`CanvasSnapshotResource` 随快照级联。
- Agent / creation-runs 相关表不在这 7 张内，见 §5.3；不要提前把它们的字段塞进 `payload`。
- `revision` 用 `BigInt`。API 输出前统一 `Number(revision)`；不要直接把 `BigInt` 交给 `JSON.stringify`（会抛 `Do not know how to serialize a BigInt`）。

**隐藏项目**：画布任务需要关联一个自动创建、不在 C 端项目列表出现的项目。给 `Project` 增加来源字段：

```prisma
model Project {
  // ...
  /// 'user' | 'canvas'。canvas 项目由画布按需创建，C 端项目列表不展示。
  origin String @default("user")
}
```

`ProjectsService.list()` 过滤 `origin = 'user'`；`CanvasProject.projectId` 指向这个隐藏项目。不要用名称前缀或「被画布引用」推断隐藏——项目改名或引用被清理后都会失效。

### 5.2 电商表

上游 migration 79 的 8 张表 → 本仓 9 个 Prisma 模型（不是 1:1，两名差异在表内注明）：

| 上游表 | 本仓模型 | 差异 |
| --- | --- | --- |
| `ecommerce_projects` | `EcomProject` | 同名职责 |
| `ecommerce_creative_recommendations` | `EcomRound` | 方向与轮次合并：一次「分析 + 4 方向 + 选定」记一轮 |
| `ecommerce_agent_runs` | `EcomRound`（`runId` 列） | 不复刻独立 run 表，改由 `AgentRun` 承载执行，`EcomRound.runId` 关联 |
| `ecommerce_agent_pages` | `EcomPage` | 同名职责 |
| `ecommerce_agent_analyses` | `EcomAnalysis` | 同名职责，1 小时签名缓存 |
| `ecommerce_agent_canvas_versions` | `EcomCanvasVersion` | 同名职责 |
| `ecommerce_knowledge_sources` | `EcomKnowledgeSource` | 同名职责 |
| `ecommerce_knowledge_entries` | `EcomKnowledgeEntry` | 同名职责 |
| —（上游存磁盘 / 设置） | `EcomSkill` / `EcomCategory` | Skills 与品类字典入库，便于后台管理与检索 |

本仓落 Prisma：

- `EcomProject`（ownerId、商品指纹、标题、平台、语言、时间戳）
- `EcomRound`（projectId、runId、utterance、方向 id、快照、状态）
- `EcomPage`（roundId、index、role、brief/page JSON、taskIds、batchId、outputAssetIds、status）
- `EcomKnowledgeSource` / `EcomKnowledgeEntry`（知识域、来源、版本、许可、审核状态、有效期）
- `EcomSkill`（名称、用途、来源目录、版本、许可、启停、快照正文）
- `EcomCategory`（根行业 + 分类节点树，只读字典）
- `EcomCanvasVersion`（海报画布版本快照）
- `EcomAnalysis`（Brief 缓存，按参考图 + 描述 + 平台签名，1 小时有效）

**知识包初始化**：复刻上游「首启事务内导入离线包 + 系统设置 `ecommerce_knowledge_bundle_receipt` 记录已安装」。同包再启动跳过；版本变化只合并缺失行、保留管理员审核/停用状态。数据与安装记录同事务提交或回滚。

### 5.3 Agent 表

产品侧 Agent 与画布 Agent **共用同一套** 4 张表，不建平行表（产品设计背景见 [`agent-integration-design.md`](agent-integration-design.md)，这里给出落库定义，实施以本段为准）：

```prisma
model AgentSession {
  id            String    @id @default(cuid())
  ownerId       String
  projectId     String
  title         String    @default("新会话")
  styleLock     String    @default("{}")   // JSON
  lastMessageAt DateTime?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  owner    User           @relation(fields: [ownerId], references: [id])
  project  Project        @relation(fields: [projectId], references: [id])
  messages AgentMessage[]
  runs     AgentRun[]

  @@index([ownerId, updatedAt])
  @@index([projectId])
}

model AgentMessage {
  id              String   @id @default(cuid())
  sessionId       String
  role            String   // 'user' | 'assistant' | 'system'
  content         String
  meta            String?  // 计划快照、素材引用、模型名等 JSON
  clientMessageId String?
  createdAt       DateTime @default(now())

  session AgentSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)

  @@unique([sessionId, clientMessageId])
  @@index([sessionId, createdAt])
}

model AgentRun {
  id              String    @id @default(cuid())
  sessionId       String
  ownerId         String
  projectId       String
  utterance       String
  plan            String    @default("{}")   // 冻结后的计划 JSON
  styleLock       String    @default("{}")
  status          String    @default("planning")
  // planning | awaiting_input | awaiting_confirm | running | handoff | succeeded | partial | failed | cancelled
  estimateCredits Int       @default(0)
  actualCredits   Int       @default(0)
  cancelRequested Boolean   @default(false)
  errorCode       String?
  confirmedAt     DateTime?
  expiresAt       DateTime?                  // 待确认计划过期，默认 24 小时
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  session AgentSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  steps   AgentStep[]

  @@index([sessionId, createdAt])
  @@index([ownerId, status])
  @@index([status, updatedAt])
}

model AgentStep {
  id              String    @id @default(cuid())
  runId           String
  stepIndex       Int
  ref             String
  title           String
  capability      String
  modelKey        String                     // 服务端选定，不来自 LLM
  inputRefs       String    @default("[]")   // asset:A1 / step:s1.output
  inputAssetIds   String    @default("[]")
  dependsOn       String    @default("[]")
  params          String    @default("{}")
  status          String    @default("pending")
  // pending | running | succeeded | partial | failed | skipped
  primaryTaskId   String?
  taskIds         String    @default("[]")
  batchId         String?
  outputAssetId   String?
  outputAssetIds  String    @default("[]")
  estimateCredits Int       @default(0)
  actualCredits   Int       @default(0)
  attempt         Int       @default(1)
  errorCode       String?
  startedAt       DateTime?
  finishedAt      DateTime?

  run AgentRun @relation(fields: [runId], references: [id], onDelete: Cascade)

  @@unique([runId, stepIndex])
  @@index([runId, status])
  @@index([primaryTaskId])
  @@index([batchId])
}
```

`User` / `Project` 补反向关系；`ApiCallLog` 增加 `agentRunId String?` 与 `@@index([agentRunId])`（token 用量已由既有 `inputTokens` / `outputTokens` / `usageAvailable` 承载，不新增列）。

画布 Agent 与产品 Agent 的差别只在工具集、审批策略与快照哈希，不在表结构。

---

## 6. 接口

### 6.1 画布（16 条，含 1 条 WS）

| 方法 | 路径 | 鉴权 | 限流 | 说明 |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/canvas-projects` | JWT | 120/min/user | `page` / `pageSize` / `projectId` / `q` / `sort` |
| GET | `/api/v1/canvas-projects/:id` | JWT | 240/min/user | ETag `W/"canvas-<revision>"`，命中 304 |
| GET | `/api/v1/canvas-projects/:id/sync-status` | JWT | 240/min/user | `revision` / `serverTime` / `leases` / `agent` |
| POST | `/api/v1/canvas-projects/:id/edit-lease` | JWT | 240/min/user | `acquire` / `renew` / `release` |
| PATCH | `/api/v1/canvas-projects/:id/operations` | JWT | 120/min/user | **唯一写入口**，body ≤ 5 MiB |
| DELETE | `/api/v1/canvas-projects/:id` | JWT | 30/min/user | 有活跃租约拒绝 |
| GET | `/api/v1/canvas-projects/:id/history` | JWT | 60/min/user | 快照列表，不返回 `payload` |
| GET | `/api/v1/canvas-projects/:id/history/:snapshotId` | JWT | 60/min/user | 单快照正文（只此一个读取入口） |
| POST | `/api/v1/canvas-projects/:id/history/:snapshotId/restore` | JWT | 10/min/user | 回滚，必须带 `revision` |
| GET | `/api/v1/canvas-projects/:id/share` | JWT | 60/min/user | 分享状态 |
| POST | `/api/v1/canvas-projects/:id/share` | JWT | 20/min/user | 开启 / 过期 / 轮换 |
| DELETE | `/api/v1/canvas-projects/:id/share` | JWT | 20/min/user | 关闭分享 |
| POST | `/api/v1/canvas-projects/:id/realtime-ticket` | JWT | 60/min/user | 60 秒一次性 WS 票据 |
| WS | `/api/v1/canvas-projects/:id/realtime?ticket=…` | 票据 | — | 握手校验票据，Origin 白名单 |
| GET | `/api/v1/public/canvas-shares/:token` | 公开 | 120/min/IP | 清洗后的公开文档 |
| GET | `/api/v1/public/canvas-shares/:token/resources/:assetId/file` | 公开 | 300/min/IP | 资源代理，支持 Range |

响应统一走 `ResponseInterceptor` 的 `{ code: 0, data, message: '' }`。**304 是例外**：`GET /:id` 命中 ETag 时直接 `res.status(304).end()`，不套信封；前端 `request()` 必须把 304 当成功并保留本地文档。

### 6.2 画布错误码 `423xx`

| code | HTTP | 语义 | 前端动作 |
| --- | --- | --- | --- |
| `42301` | 409 | 字段基线冲突 | 保留本地草稿，拉最新文档，按字段 rebase |
| `42302` | 404 | 操作对象已删除 | 从本地文档移除，提示「已删除」 |
| `42303` | 409 | revision CAS 并发写 | 同 `mutationId` 自动重放 |
| `42304` | 409 | 编辑租约冲突 | 提示「其他窗口正在编辑」，转只读 |
| `42305` | 409 | `mutationId` 复用但摘要不同 | 生成新 `mutationId` 重试 |
| `42306` | 428 | 缺少 / 非法基线 revision | 先刷新再提交 |
| `42307` | 409 | 媒体未就绪 | 等任务完成或重新生成 |
| `42308` | 404 | 资源不存在或无权访问 | 移除引用 |
| `42309` | 503 | 存储只读 / 总开关关闭 | 提示维护中，禁用写入 |
| `42310` | 409 | 配额超限 | 提示清理或升级 |
| `42311` | 413 | 文档 / 请求体过大 | 清理节点或拆分画布 |
| `42312` | 404 | 分享不存在 / 过期 / 关闭 | 公开页统一 404，不区分原因 |

错误体仍由 `AllExceptionsFilter` 输出 `{ code, data: null, message }`，不为画布另写信封。新增两段码（`423xx` 画布、`424xx` 电商）必须同批登记到 `docs/api-contract.md` 与 `docs/error-copy.md`。

### 6.3 电商（对齐上游 `ecommerce_agent.go` 路由）

| 上游 | 本仓 | 说明 |
| --- | --- | --- |
| `POST /agent/quote` | `POST /api/v1/ecommerce/quote` | 报价 |
| `POST /agent/analyze` | `POST /api/v1/ecommerce/analyze` | 图 → Brief + 4 方向 |
| `POST /agent/recommend` | `POST /api/v1/ecommerce/recommend` | 方向重算 |
| `POST /agent/help-write` | `POST /api/v1/ecommerce/help-write` | 文案助手（**不建任务**，走文本工具） |
| `POST /agent/generate` | `POST /api/v1/ecommerce/generate` | 逐页生成 |
| `POST /agent/generate/stream` | `POST /api/v1/ecommerce/generate/stream` | POST SSE |
| `POST /canvas/placeholder` | `POST /api/v1/ecommerce/poster/placeholder` | 海报占位 |
| `POST /canvas/save` | `POST /api/v1/ecommerce/poster/save` | 海报保存（**派生投影，不落 `CanvasProject`**） |
| `GET /canvas/:projectId` | `GET /api/v1/ecommerce/poster/:projectId` | 读海报 |
| `GET /task/:taskId` | 复用 `GET /api/v1/tasks/:id` | 不另建任务接口 |
| `GET /agent/projects/:projectId/task` | `GET /api/v1/ecommerce/projects/:id/task` | 项目任务 |
| `POST /task/:taskId/cancel` | 复用现有取消接口 | 不另建 |
| 项目 CRUD | `/api/v1/ecommerce/projects*` | |
| 知识 / 技能 / 品类 | `/api/v1/ecommerce/{knowledge,skills,categories}*` | 读取公开、写入后台 |
| 导出 | `/api/v1/ecommerce/export/:assetId` | 受限同源流，32 MB，仅本人 PNG/JPEG/WebP |

电商错误码 `424xx`：`42401` 商品图不合法、`42402` 平台不支持、`42403` 页数越界、`42404` 计划校验失败、`42405` 商品/历史不匹配、`42406` 文案高风险词、`42407` 知识包未就绪、`42408` 功能关闭。

**关键改写**：上游 `/canvas/*` 是 Fabric 海报画布，本仓海报画布是**派生投影**（§8），不写 `CanvasProject`；只有用户点「在画布中继续编辑」才物化到无限画布。

### 6.4 画布 Agent

声明式工具 + 服务端审批 + 快照哈希：

| 工具 | 说明 | 审批 |
| --- | --- | --- |
| `canvas_read` | 读文档 / 节点 | 否 |
| `canvas_apply_ops` | `{snapshotHash, ops}` | 是 |
| `node_create` / `node_patch` / `edge_create` | 显式字段，禁任意 metadata / URL / 删除 | 是 |
| `generation_request` | 走 `createTask`，预算 / 配额 | 是 |
| `memory_update` | 长期记忆，可撤销 | 视设置 |

工具 schema 与 handler 在装配期一一对应，缺绑定启动失败（复刻上游 `buildCloudAgentRegistry` 的 panic 思路，本仓改为 `assert` + 启动失败）。只读模式禁写。

---

## 7. 协议

### 7.1 operations 请求

```ts
export interface CanvasOperationsRequest {
  mutationId: string;             // 1..160
  baseRevision?: number;          // 仅 create_canvas 与只读校验使用
  operations: CanvasOperation[];  // 1..500
  editProofs?: CanvasEditProof[]; // ≤ 500，nodeId 不重复
}

export type CanvasOperation =
  | { type: 'create_canvas'; id?: string; patch?: Record<string, unknown> }
  | { type: 'create_node'; node: CanvasNode }
  | { type: 'patch_node'; id: string; patch: Record<string, unknown>; before: Record<string, unknown> }
  | { type: 'remove_node'; id: string; expected: CanvasNode }
  | { type: 'create_connection'; connection: CanvasConnection }
  | { type: 'update_connection'; id: string; connection: CanvasConnection; expected: CanvasConnection }
  | { type: 'remove_connection'; id: string; expected: CanvasConnection }
  | { type: 'set_field'; field: string; value?: unknown; beforeValue?: unknown };
```

`patch` / `before` 的键是**叶子路径**（点号分隔），例如 `metadata.prompt`、`position.x`，不是整对象替换。

### 7.2 校验规则

| 操作 | 必填 | 规则 |
| --- | --- | --- |
| `create_canvas` | 首条 | 仅画布不存在时允许；`id` 若给出必须等于路径 id；`patch` 只允许顶层白名单 |
| `create_node` | `node.id` / `node.type` | id 已存在时内容相同幂等通过，内容不同冲突 |
| `patch_node` | `id` / 非空 `patch` / 非空 `before` | `before` 逐路径比较；`id` 不可改；`updatedAt` 不参与基线 |
| `remove_node` | `id` / `expected` | 整对象基线（忽略 `updatedAt`）；级联删除相关连线 |
| `create_connection` | `connection.id` / 两端节点存在 | id 已存在时内容相同幂等通过 |
| `update_connection` | `id` / `connection.id` 一致 / `expected` | 两端节点存在；基线或目标值任一匹配即允许 |
| `remove_connection` | `id` / `expected` | 不存在时幂等通过 |
| `set_field` | 白名单字段 | `beforeValue` 缺失按 `null`；当前值等于基线或目标值才允许 |

`baseRevision` **不是硬 CAS**：只用于 `create_canvas` 基线校验与「新画布不能用已有版本」判断。真正的并发保护是「字段基线 + DB revision CAS」。

### 7.3 摘要与幂等

```ts
digest = sha256('canvas-mutation:v1:' + canonicalJson({
  mutationId, baseRevision, operations
}))
// editProofs 不参与：租约是瞬时授权，重放时可能已过期
```

- 服务端算摘要，客户端不传摘要。
- `CanvasMutationReceipt` 唯一键 `(ownerId, canvasId, mutationId)`。
- 同 `mutationId` + 同摘要：直接返回 `resultJson`（`{ summary, document }`），不重放操作。
- 同 `mutationId` + 不同摘要：`42305`。
- 回执与画布更新在**同一事务**；回执写入失败则整笔回滚，不留「已提交但不可重放」的文档。
- 回执 TTL 7 天，定时清理；删除画布时一并删除。
- canonical JSON 要求：对象键排序、无多余空白、拒绝 `undefined` / `NaN` / `Infinity`、数字最短表示。算法带 `v1` 前缀，未来变更不复用旧回执。

### 7.4 写入算法（`PATCH /:id/operations`）

1. **参数校验**（DTO）：`canvasId` 1..80，`mutationId` 1..160，`operations` 1..500，`editProofs` ≤ 500 且 `nodeId` 不重复；`baseRevision` 为 0..`Number.MAX_SAFE_INTEGER-1`。
2. **算摘要**，进入 per-canvas 进程内互斥锁（`canvas-mutex.ts`），减少无效事务。
3. **开启事务**：
   a. 行锁：`SELECT id FROM "CanvasProject" WHERE id = $1 AND "ownerId" = $2 FOR UPDATE`；不存在则记 `existing = null`。
   b. **先建回执**（`INSERT … ON CONFLICT DO NOTHING`）。冲突时读旧回执：摘要不同 → `42305`；相同 → 返回旧 `resultJson`。
   c. 判定 `create_canvas`：画布不存在时首条必须是它；已存在时任何 `create_canvas` 都是冲突。
   d. 读当前文档：存在则用行字段覆盖 `payload` 同名值；不存在则构造 `{ id, nodes: [], connections: [] }` 并应用 `create_canvas.patch` 白名单字段。
   e. **应用 operations**（纯函数 `applyCanvasOperations`），冲突 / 对象缺失分别抛 `42301` / `42302`。
   f. **文档校验**：`nodes` / `connections` 是数组；节点 `id` / `type` 非空且 id 唯一；连线两端存在；`payload` ≤ 4 MiB；媒体引用属于本人且可见（§7.6）。
   g. **租约校验**：§7.5。
   h. **配额校验**：按 `payload` 增量与 `canvas.quotaBytes` 判定。
   i. **revision CAS**：
      - 新建：`INSERT … VALUES (…, 1, now(), now()) ON CONFLICT (id) DO NOTHING`；`rowCount !== 1` → `42303`。
      - 更新：`UPDATE "CanvasProject" SET payload=$1, title=$2, projectId=$3, revision=revision+1, "updatedAt"=now() WHERE id=$4 AND "ownerId"=$5 AND revision=$6`；`rowCount !== 1` → `42303`。
      - 行不存在时不重试、不回落成创建；删除后的画布不能被迟到写入复活。
   j. **回执落结果**：写 `resultJson`（含 `summary` 与完整 document）与 `revision`。
4. **提交成功后**：失效该画布的 `sync-status` 缓存（如有）→ `RealtimeHub.invalidate(ownerId, canvasId)` → 异步写快照（§7.7），不阻塞响应。
5. 异常映射：`42301`–`42305` 按错误码表；其余走 `AppError` / 500。

`create_canvas` 的特殊点：新建时 `revision` 从 0 开始，首次写入后为 1；`patch` 只允许顶层白名单，不允许塞 `nodes` / `connections`；新画布不能带 `baseRevision > 0`（`42306`）。

### 7.5 编辑租约与 `editProofs`

`POST /:id/edit-lease`：

```ts
{ action: 'acquire' | 'renew' | 'release', nodeId, sessionId, token }
```

- 首次 `acquire` 不传 `token`；服务端生成 32 字节 token，返回 `{ lease, token, serverTime }`。
- `acquire`：无活跃租约 → 创建，`expiresAt = now + 30s`；`sessionId` + `token` 匹配 → 续期；凭据不匹配 → `42304`。
- `renew` / `release` 必须匹配，否则 `42304`；`release` 删行。
- 所有操作在画布行锁内；画布不存在 → `40400`。
- 租约按 `(ownerId, canvasId, nodeId)` 唯一；同一节点同一时刻只允许一个编辑者。

`editProofs` 是「本次改写这些节点的凭据」：

- 某节点的 **authored 字段**发生变化时，必须有活跃租约且 `lease.token === proof.token && lease.sessionId === proof.sessionId`。
- 每个活跃租约对应的节点，若 authored 字段变化，必须在本请求的 `editProofs` 中出现；否则 `42304`。
- authored 字段：节点 `title`；`metadata.content` / `metadata.richText`（仅 `text` / `markdown` / `script` 节点）；`metadata.prompt` / `metadata.composerContent`；`metadata.generationSpec.prompt`。
- 非 authored 字段（`metadata.taskId` / `taskStatus` / `taskUpdatedAt` / 结果回填 `content`）不需要租约，允许生成回写与 Agent 写入。
- 节点删除 / 新建不要求租约；`remove_node` 仍受 `expected` 基线保护。

区分目的：**结果回写不应该抢走用户的文本编辑权**。锁住整个节点会让「任务完成回填图片」与「用户正在改提示词」互相阻塞。

### 7.6 文档校验与媒体引用

- 顶层必须是对象；`nodes` / `connections` 是数组。
- 节点：`id` 非空字符串；`type` 非空；`position` 若存在必须是 `{x,y}` 数字；`width` / `height` 若存在必须是正数。
- 连线：`id` / `fromNodeId` / `toNodeId` 非空；两端在 `nodes` 中；`fromNodeId !== toNodeId`。
- 媒体引用：扫描 `metadata.content` / `metadata.storageKey` / 其他资源 id 字段，收集 `assetId`；按 `ownerId` 查 `Asset`，必须存在、`status = 'visible'`、`project.deletedAt = null`。缺任何一个 → `42308` / `42307`。
- 不把「URL 可访问」当引用有效：画布存 `assetId` 或 `storageKey`，不是外链。外链图片必须先落成 `Asset`。
- `payload` 内不得出现 `apiKey` / `token` / `secret` / `password` 等字段，写入口直接拒绝。

### 7.7 快照与历史

- 每次成功写入后比较新旧文档内容（忽略 `revision` / `updatedAt` / `createdAt` / `viewport` / `remoteContentHash`）。
- 有变化且距上次快照 ≥ 5 分钟 → 自动快照 `reason='automatic'`；无变化不写。
- 回滚前强制快照 `before_restore`；资源修复前 `before_resource_repair`。
- 每画布最多 20 条，超限按 `createdAt` 删最旧；删快照先删 `CanvasSnapshotResource` 再删 `CanvasSnapshot`。
- 快照存**旧文档**（写入前 `payload`），`revision` 是旧 revision，历史列表「回到这一版」语义才清晰。
- 写快照时扫描旧文档资源引用写 `CanvasSnapshotResource`；`Asset` 删除前检查该表，存在则 409 提示「该素材仍被画布历史引用」。快照清理后引用行随快照删除，素材才可删。素材 `status='hidden'` 不阻止历史读取，公开分享会过滤。
- `POST …/restore`：body 必须带当前 `revision`（缺 `42306`，不匹配 `42303`）。事务内：读当前 → 强制快照 → 用快照 `payload` 覆盖但保留当前 `id` / `projectId` / `createdAt` → `revision + 1` → 写回执（`mutationId = restore:<snapshotId>:<revision>`）。提交后 `invalidate`。**回滚是新增一个 revision，不是把 revision 拨回去**——拨回去会让已发出的 ETag 与回执指向错误版本。

### 7.8 实时通道

票据（浏览器 WS 不能带 `Authorization` 头，故不复用 Bearer）：

1. `POST /:id/realtime-ticket` 生成 32 字节随机票据，只返回一次。
2. 服务端存 `sha256(ticket)`：`SET canvas:ws-ticket:v1:<hash> {ownerId,canvasId} EX 60 NX`。**不做内存回退**，Redis 不可用时票据接口直接失败。
3. 握手 `GET …/realtime?ticket=…`：`GETDEL` 消费票据，校验 `ownerId` / `canvasId` / 过期；票据一次性。
4. 失败一律 `close(1008)`，不回显原因。

票据放 query 而非 `Sec-WebSocket-Protocol`：后者在部分代理与库组合下会被改写，排查成本高；query 可能进 Nginx 访问日志，故 TTL 仅 60 秒且一次性。

挂载：Nest 全局前缀不作用于 WS 路径，`@WebSocketGateway({ path })` 也不支持 `:id`，因此用**原生 `ws` 挂到 HTTP server** 的 `upgrade` 事件，按正则匹配路径、校验 Origin 命中 `buildCorsAllowList()`、消费票据后 `handleUpgrade`。不使用 socket.io。`maxPayload` 32 KiB。

事件：

| 方向 | type | 载荷 | 说明 |
| --- | --- | --- | --- |
| S→C | `welcome` | `{ selfId, peers, serverTime, revision }` | 握手成功 |
| S→C | `peer` | `{ peer }` | 新 peer 或位置更新 |
| S→C | `leave` | `{ peerId }` | peer 离开 |
| S→C | `invalidate` | `{ revision }` | 文档已变更，客户端按 revision 决定是否重拉 |
| S→C | `heartbeat` | `{ serverTime }` | 15 秒一次 |
| C→S | `presence` | `{ cursor?, drag?: [{id,x,y,width,height}] }` | 唯一允许的客户端帧 |

- 客户端只允许发 `presence`，其他 type `close(1008)`。
- 80 条/秒上限（1 秒窗口计数）；`drag` 最多 20 节点，字段必须是有限数字。
- presence 是瞬时数据，**不落库**。
- `invalidate` 不携带文档：慢消费者不传大 payload，推送体积与文档大小解耦。

设备号与多实例：房间 key `canvas:realtime:v1:<ownerIdB64>:<canvasIdB64>`；设备号 1..64，Redis sorted set（member `<number>:<peerId>`，score `now+60s`），抢占 / 续期 / 释放用 Lua；Redis 不可用时设备号分配直接失败，**不做进程内 1..64 回退**。每个实例订阅同一房间，`publish` 带 `source` 实例 id，收到自己的消息丢弃；`hello` 让其他实例回发 `peer`。慢消费者发送队列满 128 条直接断开。

心跳每 15 秒复核：用户仍存在、`status='active'`、`tokenVersion` 未变；画布仍存在且属于该用户；否则 `close(1008)`。连续 2 个周期无 pong / 任意帧 → 关闭。

降级边界：生产不降级（启动门禁 + `/health/ready` 探针）；`development` / `test` 允许内存 Hub + 前端 2 秒轮询 `sync-status`。**任何环境**下文档写入都不依赖 Redis，实时故障不能阻塞 `PATCH /operations`。

### 7.9 分享

- 启用：生成 32 字节随机 token，base64url（43 字符）。存库 `tokenHash = sha256(token)`（查找用）与 `tokenCipher`（现有加密工具加密，所有者可再次看到链接）。
- 轮换 `rotate=true` 生成新 token 覆盖 hash/cipher，旧链接立即失效；关闭 `enabled=false` 不删行；`expiresDays` 0..365，0 为永不过期。
- 公开读取统一 404（不存在 / 已关闭 / 已过期 / token 非法），不区分原因。
- 公开投影白名单：
  - 顶层：`id` / `title` / `createdAt` / `updatedAt` / `backgroundMode` / `showImageInfo` / `viewport` / `connections` / `nodes` / `chatSessions: []` / `activeChatId: null` / `previsScenes: []`。
  - 节点：`id` / `type` / `title` / `position` / `width` / `height` / `parentId` / `metadata`。
  - `metadata` 只保留上游 `publicCanvasMetadataKeys` 白名单；删除 `publicCanvasForbiddenKeys`：`apiKey` / `storageKey` / `taskId` / `taskStatus` / `taskProgress` / `taskStage` / `taskCreatedAt` / `taskUpdatedAt` / `errorDetails` / `references`。
  - 资源字段统一改写成代理 URL `/api/v1/public/canvas-shares/<token>/resources/<assetId>/file`；`storageKey` 永不出现在公开响应。
- 资源代理校验：hash 命中、`enabled=true`、未过期、`assetId` 在该分享文档允许集合内、`Asset.ownerId === share.ownerId`、素材 `visible`。支持 Range（206 合法 / 200 无 Range / 416 非法）；`Content-Type` 取 `Asset.format`；响应头 `X-Content-Type-Options: nosniff`、`Content-Disposition: inline`（音视频/图片），HTML/SVG 不允许 `inline`（强制 `attachment` 或 `text/plain`）；`Cache-Control: private, max-age=60`。

### 7.10 生成、能力与回填

新增 4 个能力定义，加入 `definitions/index.ts` 的 `CAPABILITY_PLUGINS`：

| id | modality | model.capability | inWorkbench | 默认 creditCost |
| --- | --- | --- | --- | --- |
| `canvas_image` | `image` | `image` | false | 10 |
| `canvas_text` | `text` | `text` | false | 2 |
| `canvas_video` | `video` | `video` | false | 20 |
| `canvas_audio` | `audio` | `audio` | false | 10 |

`creditCost` 只是代码默认值；运行期以 `CapabilityPricing` 为准（缺行时固定价能力回落本表），实扣再叠用户分组倍率。

必须处理的声明细节：

1. `params` 必须声明画布节点会传入的所有键——`sanitizeParams` 只保留声明过的 key，漏声明会静默丢参数。建议：`prompt` / `negativePrompt` / `ratio` / `size` / `duration` / `resolution` / `voice` / `style` / `referenceMode`。
2. `buildPrompt` 必填；节点没有提示词时给稳定兜底，不抛错。
3. `model.intent` 与 `modality` 一致；图片复用 `generateImageIntent`，视频复用 `imageToVideoIntent`，文本 / 音频需新增 `textIntent` / `audioIntent`（集中在 `capabilities/model-mapping.ts`）。
4. `modality: 'audio'` 需要先把 `backend/src/common/modality.ts` 的 `Modality` 扩展为 `'text' | 'image' | 'video' | 'audio'`，否则 `assertCapabilityIntegrity` 的类型与运行时校验都会拒绝。
5. 画布能力**不能出现在 C 端导航**。给 `CapabilityPlugin` 增加展示面标记：

```ts
export type CapabilitySurface = 'product' | 'canvas';

export interface CapabilityPlugin {
  // ...
  surface?: CapabilitySurface; // 缺省 'product'
}
```

`GET /capabilities` 默认只返回 `surface === 'product'`；画布内部通过 `getCapability()` 取 `canvas_*`。否则用户会在顶导看到「画布图片」并点进通用表单。

节点类型 → 能力映射只在 `domain/capability.registry.ts` 一处维护；`metadata.generationSpec` 决定 mode 与参数；不在表里的节点不参与生成；**不允许前端自选能力 id**，服务端按节点类型映射。

隐藏项目与任务创建：画布首次生成时创建 `Project{ origin: 'canvas', name: '画布 ' + canvasId }`，写回 `CanvasProject.projectId`；任务复用 `TaskAdmissionService.admit()`：

```ts
admission.admit({
  ownerId,
  dto: {
    projectId: hiddenProjectId,
    capability: NODE_CAPABILITY[node.type],
    modelKey: node.metadata.generationSpec.modelId,
    inputAssetIds: collectInputAssets(node),
    params: buildCanvasParams(node),
    idempotencyKey: `canvas:${canvasId}:${node.id}:${taskAttempt}`,
  },
});
```

- `modelKey` 必填，节点未选模型时前端必须先让用户选，服务端返回 `40005`，不猜默认模型。
- 批量：一次提交 N 个节点 → N 个独立任务、各自账单；`outputPlan` 不适用于画布（画布层已按节点拆开）。
- 重试：复用 `retryTask` 语义，但画布重试生成新 `taskAttempt`，且只允许在该节点 `metadata.taskId` 仍是失败任务时执行。
- 取消 / 失败退款沿用现有账单状态机，画布不直接改积分。

结果回填：前端轮询 `GET /tasks/:id` 或订阅任务状态，成功后走 `PATCH /operations`：

```ts
{
  type: 'patch_node',
  id: node.id,
  patch: {
    'metadata.content': assetUrl,
    'metadata.storageKey': asset.storageKey,
    'metadata.taskStatus': 'succeeded',
    'metadata.taskUpdatedAt': new Date().toISOString(),
  },
  before: { 'metadata.taskId': task.id }   // 任务围栏
}
```

`before.metadata.taskId` 是围栏：只有节点仍指向该任务时才允许回填。用户换任务或删节点时，迟到回写不会覆盖。服务端受信任写入（Agent / 物化 / 修复）走 `TrustedServerMutation` 分支，跳过客户端媒体校验但仍校验任务围栏与 revision CAS。

文本 / 音频落盘（`canvas_text` / `canvas_audio` 的前置）：

- `ProtocolResult.text` → `Buffer.from(text, 'utf8')`，`format = 'text/plain; charset=utf-8'`，扩展名 `.txt`。
- `TaskMediaService.persist` 对 `text/*` 跳过图片 AIGC 角标（不走 Jimp 分支）；`Asset.format` 允许 `text/plain`。
- 音频结果：`persist` 目前只区分 `isVideo`，音频会落进图片 AIGC 分支。改为 `isVideo || isAudio` 的媒体分支，音频写 `api-only` 元数据，不调用 Jimp。
- 视频 / 音频节点引用 `Asset.id`，播放走签名 URL，公开分享走资源代理。

---

## 8. 海报画布 vs 无限画布

上游电商 `/canvas/*` 是 **Fabric 海报画布**（`PosterCanvas`：1200 宽纵向拼接、rect/image/text 对象），与无限画布是两套东西。复刻时保持区分：

| | 海报画布 | 无限画布 |
| --- | --- | --- |
| 用途 | 详情套图按阅读顺序拼接、导出长图 | 自由创作、多模态节点、协作 |
| 事实源 | `EcomRound` / `EcomPage` 派生 | `CanvasProject.payload` |
| 渲染 | 上游 Fabric → 本仓 DOM + SVG | `lib/canvas` 全量移植 |
| 数据 | 只存 `EcomCanvasVersion` 快照 | 7 张表 |
| 桥梁 | — | 用户显式「在画布中继续编辑」物化 |

`BuildCanvas` 拼接规则整体复刻：每页底矩形 + 图片 + 可选 scrim / headline / subline / bullets；hero 且 `ForbidTextOnMain` 不叠字；`PosterCanvas.version`、`meta.pageCount/successPages`。同输入必须逐字节确定。

---

## 9. 电商 Agent 全量能力

| 上游能力 | 复刻要求 |
| --- | --- |
| 五步流程 | 准备素材 → 选视觉方向 → 确认方案 → 生成图片 → 导出交付；「跳过选方向」直出方案 |
| 6 类场景 | 白底 / 单图 / 主副图 / 产品套图 / 详情图 / 营销物料，含素材位与短语组 |
| 逐张机位分配 | 20 槽位 + 详情页 20 序列 + 白底 8 + 三视图；策划时抽取写入，出图放最前 |
| 商品理解 | 视觉模型 → `Brief`（品类 / 材质 / 结构 / 配色 / 表面 / 工艺 / 关键词 / 目标用户 / 痛点 / 视觉风险 / 图上文字 / 可见卖点） |
| 4 套方向 | `Recommendation`（label / style / why / aspectRatio / pages / needText / previewPrompt） |
| 整套策划 | `Page` 全字段（role / title / goal / shot / textZone / mustShow / avoid / headline / subline / bullets / aspectRatio / needText / prompt / imagePrompt / negativePrompt） |
| 同商品续作 | 最近 20 页已提交历史；**只有商品参考图有交集才关联**；历史文案不作新规格证据 |
| 平台知识 | 36 平台 `platform_knowledge.json`（version / boundary / profiles / commonRules / restrictedPhrases） |
| 主图禁字判定 | `commercePlatformNoText` 逐字复刻 |
| 高风险词 | `commerceRestrictedPhrase`：NFKC 归一 + 标点与不可见符剥离，逐字复刻 |
| 知识库 KB01–KB19 | 离线包 + 首启事务导入 + 安装回执 |
| 创作 Skills | 白底主图 / 卖点信息图 / 多角度 / 服装试穿 / 详情长图 / Amazon A+ / 广告分镜；后台 6 小时检查 GitHub |
| 行业品类 | 26 根行业 + 64292 节点只读字典；检索用 DB + 关键词 + 规则，无向量库 |
| 文案布局 | `copy-layout` / `consumer-copy` 五版式 |
| 作品批次 | 画廊按批次、筛选、预览、单张改、重试、下载、导出长图、做成视频 |
| 单张改造 | 候选版本，原作保留，不静默覆盖 |
| 导出 | 导出全部、拼长图、受限同源流 |

**不新增电商专用能力**：页面 `role` / 场景映射到本仓既有 17 项能力（`main_image` / `detail_image` / `sku_image` / `free_create` / `multi_fusion` / `shoppable_carousel` / `enhance` / `matting`），映射只在 `domain/capability-map.ts` 一处。

---

## 10. 前端硬约束

- C 端只用 `src/ui`；后台只用 `admin-ui/components/admin`；类名合并只走 `admin-ui/lib/cn.ts`。
- 上游旧组件全部替换：`App.useApp()` → `sonner` + `useConfirm`；Modal → `Dialog` / `AlertDialog`；InputNumber / ColorPicker 手写进 `src/ui`；Segmented → `ToggleGroup`。
- 新增 shadcn：`command` / `resizable` / `scroll-area` / `toggle-group`，装后跑 `frontend/scripts/post-shadcn.mjs`。
- 画布 CSS（上游 `components/canvas` 24 个 css 共 15,873 行，排除 previs / 短剧后 9,532 行；另有 `pages/canvas` 2 个 css 109 行）与电商 CSS（13 个，12,169 行）迁入令牌体系；只用 `var(--token)`，无裸 hex，最小字号 12px。
- 画布是唯一允许全屏无页面滚动条的 C 端区域；`overflow: hidden` 只作用于画布容器。
- 路由：`/canvas` 进 `Shell()`；`/canvas/:id` 与 `/canvas/shared/:token` 进**裸外壳**（整块视口，不套 `AppLayout`）；`/ecommerce` 进 `Shell()`；`/ecommerce/shared/:token` 裸外壳。`/admin/*`、`/canvas/*` 均在 catch-all 之前。
- `/canvas` 列表页只依赖 `GET /canvas-projects`，编辑器不依赖能力清单（映射在服务端），延续「账户/交易页不因能力清单失败而白屏」的原则。

---

## 11. 后台与设置

权限点（`backend/src/admin/permissions.ts`，扁平对象按既有风格追加）：`canvas.read` / `canvas.write` / `canvas.quota` / `canvas.share_read`；`ecommerce.read` / `ecommerce.write` / `ecommerce.knowledge`。

菜单（`frontend/src/components/admin/adminNav.ts`）：

| 路径 | 页面 | 权限 |
| --- | --- | --- |
| `/admin/canvas` | 画布设置：开关、外观、绘图引擎、运行策略 | `canvas.read` 只读，`canvas.write` 可写 |
| `/admin/canvas/projects` | 画布项目列表：所有者、节点数、体积、最近更新 | `canvas.read` |
| `/admin/canvas/quota` | 配额与快照保留 | `canvas.quota` |
| `/admin/canvas/storage` | 存储只读 / 迁移状态 | `canvas.write` |
| `/admin/ecommerce` | 上线检查 + 阶段模型 | `ecommerce.read` |
| `/admin/ecommerce/platforms` | 36 平台资料 / 来源 / 待核实 | `ecommerce.knowledge` |
| `/admin/ecommerce/library` | 视觉知识库 / 创作 Skills / 行业品类三标签 | `ecommerce.knowledge` |
| `/admin/ecommerce/runs` | 运行记录 | `ecommerce.read` |

设置进 `SETTING_DEFS`（同时更新 `SETTING_GROUP_LABELS`，否则出现同名页签）：

| key | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `canvas.enabled` | boolean | true | 总开关；关闭后写入口 `42309`，读仍可用 |
| `canvas.maxPayloadBytes` | number | 4194304 | 单画布文档上限 |
| `canvas.snapshotIntervalMin` | number | 5 | 自动快照间隔 |
| `canvas.snapshotMax` | number | 20 | 每画布快照上限 |
| `canvas.shareEnabled` | boolean | true | 是否允许创建分享 |
| `canvas.writePerMinute` | number | 120 | 每用户写入限流 |
| `canvas.leasePerMinute` | number | 240 | 租约接口限流 |
| `canvas.quotaBytes` | number | 268435456 | 每用户画布总字节配额，0 = 不限 |
| `canvas.storageReadOnly` | boolean | false | 存储只读；写入口 `42309` |
| `canvas.drawingEngine` | enum | `native` | `native` / `tldraw` / `excalidraw` |
| `ecommerce.enabled` | boolean | true | 电商功能总开关（`42408`） |
| `ecommerce.analyzeModelKey` | string | `''` | 商品理解模型 |
| `ecommerce.planModelKey` | string | `''` | 策划模型 |
| `ecommerce.maxPages` | number | 15 | 单套页数上限 |
| `ecommerce.copyGuardEnabled` | boolean | true | 高风险词检查 |
| `ecommerce.skillSyncHours` | number | 6 | 技能源检查间隔 |

环境变量（进 `ENV_SPECS` + `backend/.env.example` + 三档 env）：

| 变量 | 类型 | 默认 | 校验 |
| --- | --- | --- | --- |
| `REDIS_URL` | string | `''` | development / test 可空；**production 必填**，非空时必须是 `redis://` / `rediss://` 且启动期连通 |
| `CANVAS_SHARE_SECRET` | string | `''` | 分享 token 加密密钥；启用分享时必填，长度 ≥ 32 |
| `CANVAS_WS_TICKET_TTL` | number | `60` | 1..300 秒 |
| `CANVAS_WRITE_BODY_LIMIT` | number | `5242880` | 5 MiB，上限不超过 8 MiB |
| `TEST_DATABASE_URL` | string | `''` | 测试档必填，独立 Postgres schema |

---

## 12. 里程碑

任务编号、逐文件落点与验收见任务书 §4–§6；编号级用例见本文 §14，两处编号一一对应，不得各写一套。

| 里程碑 | 内容 | 周期 | 闸口 |
| --- | --- | --- | --- |
| **X1–X5 横切** | 契约生成、错误码登记、模块约定例外、旧依赖闸口、NOTICE | 5.5–7.5d | `npm run gen:canvas-contract -- --check`、`npm run verify:conventions` |
| **M0 基础设施** | Prisma 切 Postgres、Redis（启动门禁 + 健康探针）、备份重写、测试库 schema、compose / Nginx / Vite ws | 15–25d | 后端测试全绿、备份恢复演练、env 探针 |
| **M1 画布表与唯一写入口** | 7 表、`PATCH /operations` 全协议、幂等回执、字段基线、revision CAS、媒体校验、`423xx` | 20–30d | 首建 / 重放 / 摘要冲突 / 字段冲突 / 级联 / owner 隔离 |
| **M2 文档与 operations 纯函数** | 退役迁移、`SnapshotHash`、digest、diff / setPath / 叶子基线 | 8–12d | 纯逻辑用例（可先于 M0 做） |
| **M3 媒体引用与编辑租约** | 引用归属校验、5 MiB body、租约获取 / 续期 / 过期 / 抢占 / authored 保护 | 10–15d | 租约全路径、媒体越权拒绝 |
| **M4 协作、快照、历史** | WS 票据 / 房间 / presence / invalidate、快照节流、历史、回滚、资源保护 | 25–35d | 多标签 presence、64 会话、80 条/s、5 分钟节流、20 条上限 |
| **M5 前端引擎与编辑器** | `lib/canvas` 198 源文件 + 179 组件 + 55 页面文件；13 节点、选择 / 连线 / 撤销、本地持久化、外壳 | 45–65d | 纯逻辑测试、渲染预算、大文档降级、刷新恢复 |
| **M6 分享与公开投影** | 分享 CRUD / 轮换 / 过期、公开投影清洗、资源代理；后台画布设置 | 15–25d | 轮换失效、metadata 清洗、Range、XSS |
| **M7 画布生成接入** | 4 能力 + `surface` 过滤、隐藏项目、批量、重试、回填、文本 / 音频落盘 | 20–30d | 四模态回填、退款、断点恢复 |
| **M8 repair CLI** | 资产字节 / 已删媒体 / 资源三类修复 | 5–8d | 干跑 + 幂等 |
| **E0 电商契约** | 类型、`platform_knowledge.json`、能力映射、`424xx`、契约卡 | 8–12d | 前后端字段一致 |
| **E1 电商分析** | `ProductAnalyzer`（文本工具视觉）+ 4 方向 + 五步 UI + 降级 | 10–15d | EC-01、EC-02 |
| **E2 电商策划** | PlanBuilder + PlanValidator + 机位分配 + 报价 + 审阅页 | 15–20d | EC-03–12 |
| **E3 电商执行** | PageExecutor 逐页建任务 + 批次 + 重试 + SSE + 海报画布 + 导出 | 20–28d | EC-13、PC-01 |
| **E4 电商知识** | KB01–19 离线包导入、Skills、品类字典、后台三标签、运行记录 | 20–28d | EC-14a |
| **E5 电商后台** | 权限点、菜单、设置六项、开关拦截 | 8–12d | EC-14b |
| **A1 画布 Agent** | 工具注册表、审批、快照哈希、撤销、记忆、MCP、SSE | 35–50d | CA-01–05 |
| **A2 电商 × 画布桥梁** | 物化、采纳 | 8–12d | PC-02–04 |

按上表区间求和：单人约 **292.5–429.5 人日（59–86 周，按每周 5 人日）**；5–6 人并行按关键路径约 44 周（10 个月），瓶颈在 M0 → M1 → M5 与 A1。E 系列只依赖 M0 与既有生成 / 文本链路，可与 M1–M5 并行；A1 依赖 M3 + M4。

---

## 13. 明确排除

上游混着短剧、世界引擎、Live2D、Previs 3D、时间线剪辑、团队空间、MCP 市场等域，本需求不含。复刻时：

- 跳过 `previs/**`（`lib/canvas/previs` 46 个、`components/canvas/previs` 31 个）、`canvas-short-drama*`、`drama-*`、`live2d-*`、`pixi*`、`three*` 相关文件与节点。
- `script` 节点保留为通用分镜脚本，**不接短剧域**。
- `cloud_agent_drama*`（10 个）与 `cloud_agent_previs*`（6 个）不搬。
- `knowledge` 只复刻电商知识库，不复刻短剧技能。
- 删除上游已标记死代码（`internal/model/canvas_extensions.go`、`repository/canvas_extensions.go`）。
- 这些域若将来要做，单独立项，不混进本方案。

---

## 14. 验收

### 14.1 画布
- operations：首建 / 幂等重放 / 摘要冲突 / 字段级冲突 / 删除级联 / 连线端点 / 非法基线。
- 并发：不同字段可合并、同字段后写冲突、revision CAS 失败重试。
- 租约：获取 / 续期 / 过期 / 抢占 / 无凭据改 authored 字段被拒。
- 实时：多标签 presence、断线重连、invalidate 重拉、64 会话、80 条/s、心跳复核。
- 历史：5 分钟节流、20 条上限、回滚新增 revision、资源引用阻止删除。
- 分享：轮换 / 过期 / metadata 清洗 / Range / XSS / 限流。
- 生成：`projectId` 绑定、四模态回填、批量、失败退款、断点恢复、`surface` 过滤。
- 引擎：13 节点创建 / 连线 / 撤销、5 个不变量、大文档渲染预算。
- e2e：创建、拖拽、缩放、框选、连线、撤销、协作、离线恢复、分享、生成。

### 14.2 电商

| 编号 | 用例 | 归属 |
| --- | --- | --- |
| EC-01 | 1–5 张参考图 + 描述 ≤4000 字 → `Brief` 字段齐全（品类/材质/结构/配色/表面/工艺/关键词/目标用户/痛点/视觉风险/图上文字/可见卖点） | E1 |
| EC-02 | 同一输入 1 小时内重复分析命中缓存，不重复调用视觉模型 | E1 |
| EC-03 | 4 套方向各自 `label/style/why/aspectRatio/pages/needText/previewPrompt` 非空，页数与场景一致 | E2 |
| EC-04 | 单套 ≤15 页；`detail_image` 页数落在 1–10；越界拒绝 `42403` | E2 |
| EC-05 | 逐张机位不同：同一套内 20 槽位不重复，详情/白底/三视图序列按 §9 顺序 | E2 |
| EC-06 | `capability` 不在 `runtime.effective=remote` 时计划校验失败 `42404` | E2 |
| EC-07 | `modelKey` 由服务端 `CatalogService` 选定；LLM 填写的 `modelKey` 被丢弃 | E2 |
| EC-08 | `inputRefs` 只允许本人素材或前序页产出；越权引用校验失败 `42405` | E2 |
| EC-09 | 主图禁字平台（`commercePlatformNoText`）hero 页强制无文案 | E2 |
| EC-10 | 高风险词 `commerceRestrictedPhrase`（NFKC + 零宽 + 全角标点）命中 `42406`；计划 JSON >32KB 不落库 | E2 |
| EC-11 | 报价 = `quoteCapability` × `outputPlan().length` 求和，逐页小计与总计一致 | E2 |
| EC-12 | 同商品续作只认参考图交集（最近 20 页已提交历史）；历史文案不作新规格证据；无交集不关联 | E2 |
| EC-13 | 每页一任务；余额不足整批回滚转 `partial`；单页重试走 `createTask` 重新计费，账单与退款各页独立 | E3 |
| EC-14a | 知识包首启事务导入 + 安装回执 / 同包重启跳过 / 版本变化只合并缺失行并保留审核停用；技能启停与当次快照；品类只读检索 | E4 |
| EC-14b | 功能关闭时创建 / 重试 / 执行全拦（`42408`）、历史可看可下载；导出受限（32MB、仅本人 PNG/JPEG/WebP） | E5 |

### 14.3 Agent 与桥梁

| 编号 | 用例 | 归属 |
| --- | --- | --- |
| CA-01 | 只读模式下写工具不可用，`node_create` / `node_patch` / `edge_create` 一律拒绝 | A1 |
| CA-02 | 审批卡展示目标节点 / 类型 / 修改字段 / 连线两端，与 patch 内容一致 | A1 |
| CA-03 | `snapshotHash` 与当前文档不符时拒绝写入并要求重读 | A1 |
| CA-04 | `generation_request` 走 `TaskAdmissionService.admit()`（`createTask`），预算 / 配额校验不绕过 | A1 |
| CA-05 | 工具 schema ↔ handler 缺绑定，服务启动失败 | A1 |
| PC-01 | 海报画布同输入逐字节确定；hero 禁字不叠文案 | E3 |
| PC-02 | 海报画布不写 `CanvasProject`；只有「在画布中继续编辑」才物化 | A2 |
| PC-03 | 物化可追溯：节点带 `CanvasUnitLink` 指向 `EcomPage` / 产出 Asset | A2 |
| PC-04 | 采纳不复制、不覆盖用户在无限画布上的既有改动 | A2 |

闸口命令见 `docs/testing.md` §3；证据标准见 `AGENTS.md` §7。**不得用单测自评代替真实模型会话与真实浏览器验收**。

---

## 15. 风险

| 风险 | 对策 |
| --- | --- |
| Postgres 迁移波及全仓 | M0 独立完成并演练，`db-url.js` / `env-files.ts` 同批改 |
| 198 文件引擎移植量大 | 先纯逻辑 + 单测，再 DOM；保留 5 个不变量 |
| 上游旧组件替换遗漏 | 先产出使用清单，CI 禁引旧组件；海报画布 DOM + SVG |
| 电商 `index.tsx` 2,810 行照搬 | 强制拆 5–7 hook，禁止单文件 |
| 知识包 / 36 平台口径漂移 | 随包交付 + 安装回执 + 版本化，前后端读同一份 JSON |
| 短剧 / 3D 域误入范围 | §13 显式排除，CI 加禁止引入检查 |
| 前端测试基线被高估 | 按实测 3 个前端测试 + 79 个 Go 用例排期，缺口在 M5 内补 |
| 单人排期失真 | 按里程碑 2 后端 + 2 前端并行，不按人日承诺 |

---

## 16. 第一批可执行

1. **M0**：Prisma 切 Postgres、Redis 接入、备份重写、测试库 schema；现有后端测试跑绿。
2. 移植 `domain/canonical.ts`（退役节点迁移 + `SnapshotHash` + digest）与 operations 纯函数（diff / setPath / 叶子基线），补单测——**M1 的地基，可脱离 Postgres 先做**。
3. 建 `CanvasProject` + `CanvasMutationReceipt` 两表 + `create_canvas` / `create_node` 最小闭环 + 集成测试。
4. 移植 `lib/canvas` 纯逻辑（document / spatial-index / connection-policy / operation-contract / layout / render-budget）+ 上游 3 个前端测试跑绿。
5. **E0**：`ecommerce/domain/{ecom.types,platform-rules,platform_knowledge.json,capability-map,copy-layout,display-slots}.ts` + `424xx` + 契约卡。
6. `ProductAnalyzer` + `/ecommerce/analyze` + 假文本上游集成测试；前端五步 UI 骨架（场景联动 + 方向卡 + 降级）。
7. `PlanBuilder` + `PlanValidator` + 报价 + 审阅页；`PageExecutor` 跑通一套详情图 6 模块端到端。
8. 海报画布投影 + 确定性测试 + 导出长图。
9. 知识包离线导入 + 安装回执 + 后台三标签。