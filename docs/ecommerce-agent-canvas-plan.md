# 电商 Agent 与画布功能 · 实现方案

状态：方案设计，未实施。最后更新 2026-12-03。

关联：`docs/agent-integration-design.md`（Agent 编排内核）、`docs/canvas-port-design.md` 与 `docs/canvas-detailed-design.md`（无限画布）、`docs/agent-prd.md`、`docs/product-detail-generation.md`、`docs/model-architecture.md`。参照实现：上游 `open-ai-canvas`（影策，MIT）的 `/ecommerce` 电商 Agent、海报画布 `PosterCanvas`、云端画布 Agent 工具层，以及本仓已有的 `detail_image` / `sku_image` / `shoppable_carousel` / `main_image` 能力定义。

本文只回答「电商 Agent 与画布这两个新入口怎么在本仓落地、彼此怎么衔接」。底层能力链路、计费与退款、Agent 状态机、画布 operations 协议的完整细节沿用上述既有文档，本文不复述。

---

## 1. 结论先行

1. **不新增第二套生成链路。** 电商 Agent 与画布的所有生成，最终都落到 `GenerateService.createTask` / `TaskAdmissionService.admit()`；能力仍只来自 `backend/src/capabilities/definitions/`。
2. **电商 Agent = 规划层，不是新的模型通道。** 商品识别、视觉方向、整套策划三段 LLM 调用复用 `TextToolService`（`source='agent'`、`billable=false`），产出**声明式方案**（`EcomPlan`），由服务端 `PlanValidator` 校验、`QuoteService` 报价、用户确认后逐页 `createTask`。
3. **「画布」分两种，不要混为一谈。**
   - **海报画布（PosterCanvas）**：电商详情套图的可视化排版结果，是**派生投影**，默认由方案数据确定性地生成，不引入无限画布引擎，不进 `CanvasProject` 表。替换参照项目的 Fabric 画布，用 DOM + SVG 渲染。
   - **无限画布（Infinite Canvas）**：走 `docs/canvas-port-design.md` 的 M0–M7 全量移植，作为**独立入口** `/canvas`。电商 Agent 与无限画布的交集只有一处：**「在画布中继续编辑本套图」** —— 把一套电商产出物化为画布节点与连线，之后在画布内继续生成/改图。
4. **画布 Agent 采用「声明式工具 + 服务端审批」**：LLM 只输出工具调用参数（增删节点、连线、触发生成），服务端校验归属、能力、快照哈希与预算后才写回，沿用参照项目 `applyCloudAgentCanvas` 的结论，但落成本仓的 operations 写入口。
5. **上线顺序**：电商 Agent P0（不依赖画布）→ 海报画布 → 画布素材物化/回流转 → 无限画布全量。无限画布的 P0（PostgreSQL + Redis）是硬前置，不与电商 Agent 绑定排期。

---

## 2. 与既有方案的关系

本仓已有一份画布全量移植方案和一份通用 Agent 方案，二者都把「电商 + 画布」排在最后（画布 M6「Agent 与 3D」、agent 文档 §3.4 覆盖矩阵）。本方案的定位是：

| 既有文档 | 本方案的关系 |
| --- | --- |
| `agent-integration-design.md` | 复用其 `AgentSession/Run/Step` 状态机、SSE 事件集、`PlanDraft` 契约与幂等键规则。电商 Agent 是**该编排器的一个领域投影**：同样的 Run/Step，不同的计划 schema（`EcomPlan`）与渲染。 |
| `canvas-port-design.md` / `canvas-detailed-design.md` | 无限画布完整实现沿用，不在此展开。本方案只补两块它们未覆盖的内容：① 电商套图物化为画布节点；② 画布 Agent 的工具白名单与审批（对应其 M6，但先定义契约）。 |
| `agent-prd.md` | 产品目标一致（自然语言→整套图）。本方案把它落到具体页面 `/ecommerce` 与 `/canvas`，并明确「海报画布 vs 无限画布」两种形态。 |
| `product-detail-generation.md` | 电商 Agent 的「详情套图」步骤直接复用 `detail_image` 的 `outputPlan` 与 16 个模块语义，不新造模块表。 |

**避免重复造轮子的边界**：

- 不新建「电商专用能力」或「电商专用任务表」。
- 不把 Agent 字段塞进 `CanvasProject.payload`（画布文档 §4 已明确禁止）。
- 不复刻第二份 `toolPath()` 路由表到后端。

---

## 3. 参照项目关键实现（可复用结论）

### 3.1 电商 Agent（上游 `/ecommerce`）

- **五步流程**（`web/src/pages/ecommerce/flow.ts`）：`准备素材 → 选视觉方向 → 确认方案 → 生成图片 → 导出交付`；`resolveCommerceFlow()` 把散乱页面状态折算成「当前第几步、在做什么」。
- **三段 LLM 调用**：
  1. `AnalyzeEcommerceAgent`：商品图 → `Brief`（品类/材质/结构/配色/风险）+ 4 套 `Recommendation`（视觉方向）。`ecommerce_agent.go:116`。
  2. 整套策划：产出 `[]Page`（每页 `role/title/goal/shot/textZone/mustShow/avoid/headline/bullets/imagePrompt`）。`ecommerceagent.Plan()`。
  3. 出图：每页交给宿主任务系统，不直连模型。
- **平台规则库**（`ecommerceagent/contract.go:147`）：36 个平台的 `MainSize/Ratio/WhiteBG/ForbidTextOnMain/Tone/Rules`；生成时把平台约束注入提示词，并在提交前做「高风险宣传词」保守检查。**规则缺失的事实（参数/功效/认证）不能由平台风格补全。**
- **海报画布**（`PosterCanvas` + `BuildCanvas`）：把 `[]Page` 按阅读顺序纵向拼接，每页一个图片块 + 可选文案层（headline/subline/bullets + scrim）。纯数据，无客户端引擎依赖。
- **商品记忆**：同商品连续创作读取最近 20 页已提交历史，**只有商品参考图有交集才关联历史**；历史文案不作为新规格的证据（`ecommerce_rounds.go` / `continuation.ts`）。

### 3.2 云端画布 Agent（上游 `cloud_agent_*`）

- **工具注册表**（`cloud_agent_tool_registry.go`）：工具定义（JSON schema）与执行绑定在装配期必须一一对应，缺绑定 `panic`。
- **画布写操作**（`cloud_agent_tools_canvas.go`）：只允许显式 `create/update node` 与 `edge`，**禁止**任意 metadata / URL / 删除；连线必须满足节点类型的输入约束，不合法直接拒绝并回可读原因让模型重试。
- **快照哈希 + 审批**：写入前算 before/after 快照哈希，`RuntimePolicy` 决定是否需要人工审批，审批通过后带 `snapshotHash` 写回，防止覆盖用户已改内容（`cloud_agent_step_hash.go` / `cloud_agent_mutation.go`）。
- **只读模式**：`read_only` 运行时只能读画布与规划，不能写。

### 3.3 照搬 vs 改写

| 参照点 | 照搬 | 改写原因 |
| --- | --- | --- |
| 五步流程与 `resolveCommerceFlow` | ✅ 概念照搬 | 与本仓页面分层兼容，写成 `pages/ecommerce/utils.ts` 纯函数 |
| 三段 LLM + `Brief`/`Recommendation`/`Page` schema | ✅ 结构照搬 | 后端改用 `TextToolService`，不用上游 provider 直连 |
| 平台规则 JSON | ✅ 数据照搬（36 平台） | 作为 `ecommerce/domain/platform-rules.ts` 单一事实源，前后端共用同一份，按本仓品牌措辞校准 |
| 海报画布 `PosterCanvas` | ✅ 数据协议照搬 | 渲染改 DOM+SVG，不引 Fabric/第三方画布 |
| Fabric/antd/旧 UI 组件 | ❌ | 本仓硬约束：C 端只用 `src/ui`，后台只用 `admin-ui/components/admin` |
| 画布 Agent 工具白名单 | ✅ 照搬 | 落本仓 `PATCH /canvas-projects/:id/operations`，复用快照哈希与审批 |
| 无限画布引擎（`lib/canvas`） | ⏸ 延后 | 属 M0–M7 全量移植，不在本批；本方案的画布是「海报画布 + 物化桥梁」 |

---

## 4. 总体架构

```text
                    ┌─────────────────────────────────────────────┐
   用户入口          │ /ecommerce 电商创作                          │
                    │ 会话 · 素材 · 方向 · 方案 · 作品批次          │
                    └───────────────┬─────────────────────────────┘
                                    │ REST + SSE
                    ┌───────────────▼─────────────────────────────┐
   规划层           │ backend/src/ecommerce (EcommerceModule)     │
                    │ EcommerceController  analyze / plan / run    │
                    │ EcommerceOrchestrator 规划→确认→逐页执行      │
                    │  ├─ ProductAnalyzer  图→Brief+方向           │
                    │  ├─ PlanBuilder      方向→EcomPlan           │
                    │  ├─ PlanValidator    能力/参数/平台/素材校验   │
                    │  ├─ PageExecutor     逐页 createTask          │
                    │  ├─ PosterComposer   方案→PosterCanvas        │
                    │  └─ PlatformRules    36 平台规则单一事实源     │
                    └──────┬───────────────────────┬──────────────┘
                           │ 复用                   │ 复用
          ┌────────────────▼────────┐   ┌──────────▼─────────────┐
          │ TextToolService (50201) │   │ GenerateService         │
          │ 识别/方向/策划 LLM       │   │ → TaskAdmissionService  │
          └─────────────────────────┘   │ → Router → Task → Asset  │
                                        └──────────┬─────────────┘
                                                   │
                    ┌──────────────────────────────▼──────────────┐
   展示层            │ PosterCanvas（派生投影，不落库）              │
                    │  ──「在画布中继续编辑」──▶ 无限画布 /canvas    │
                    │      (物化为 CanvasProject 节点/连线)         │
                    │  ◀── 画布产物「采用为电商素材」──            │
                    └──────────────────────────────────────────────┘
```

**分层职责**：

- `backend/src/ecommerce/**` 只做**规划与编排**：不建任务、不扣费、不碰渠道；所有生成走 `GenerateService`。
- 海报画布是 `EcomPlan` + 任务结果的**纯函数投影**，随时可从数据重建，不是新事实源。
- 无限画布是独立模块，电商只通过一个显式「物化 / 采纳」桥梁与它交互。

---

## 5. 电商 Agent 设计

### 5.1 页面 `/ecommerce`（C 端）

按 `docs/design/standards/frontend-module-conventions.md` 的 `pages/<域>/` 分层：

```text
frontend/src/pages/ecommerce/
├── index.ts            # 唯一导出；引入 ./style.css
├── page.tsx            # 路线状态 + 写动作（分析/策划/确认/重试）
├── components.ts       # 对外 UI 控件再导出（经 src/ui 取件）
├── api.ts              # ecommerceApi 再导出 + 本地分页取数
├── hooks.ts            # useEcommerceFlow / useBrief / usePlan / usePages
├── utils.ts            # resolveCommerceFlow 等纯函数
├── constants.ts        # 平台/语言/场景选项、页数档位
├── EcomComposer.tsx    # 右栏：这次做什么 / 素材 / 描述 / 平台语言数量 / 模型规格 / 本次费用
├── DirectionCards.tsx  # 4 套视觉方向卡
├── PlanReview.tsx      # 按阅读顺序审阅每页：用途/画面/文案，可改可删可调序
├── OutputGallery.tsx   # 作品批次：进度/失败/重试/预览/单张改/做成视频/导出
├── PlatformBadge.tsx   # 平台规则、来源、待核实范围
├── PosterCanvasView.tsx# 海报画布渲染（DOM + SVG）
├── style.css
└── __tests__/
```

交互沿用参照项目已定稿的取舍（`ecommerce-workbench-redesign.md`），但按本仓令牌体系重画：

| 原则 | 落地 |
| --- | --- |
| 先讲成品用途，再讲参数 | 右栏先「这次做什么」（白底主图/详情套图/模特上身/场景图/多角度/SKU），选中后素材位与描述示例联动 |
| 场景决定素材位 | `constants.ts` 的 `SCENES` 描述每场景的必需/建议素材，缺项在原位提示 |
| 描述是主输入 | 短语可选写可选改，被加入的内容都显示并可删 |
| 费用分动作说明 | 策划、图片、视频分别显示「本次动作 + 价格」，不混一个箭头 |
| 结果就近出现 | 新任务立刻在作品区占位，单张重做产生候选版本，原作保留 |
| 失败只作用于目标 | 单张失败只重试该张；`outputPlan` 多任务按批聚合 |

**移动端**：创作/作品视图切换（沿用本仓 `pages/tool` 或工作台的既有移动模式），保持同一份输入与批次。

### 5.2 后端模块

```text
backend/src/ecommerce/
├── ecommerce.module.ts
├── ecommerce.controller.ts          # /ecommerce/*
├── application/
│   ├── orchestrator.service.ts      # 规划→确认→执行（复用 Agent 状态机语义）
│   ├── product-analyzer.service.ts  # 图 → Brief + 4 Direction
│   ├── plan-builder.service.ts      # Direction → EcomPlan
│   ├── plan-validator.service.ts    # 能力/参数/平台/素材/预算校验
│   ├── page-executor.service.ts     # 逐页 GenerateService.createTask
│   ├── poster-composer.service.ts   # EcomPlan + 结果 → PosterCanvas
│   └── product-memory.service.ts    # 同商品连续创作的历史关联
├── domain/
│   ├── ecom.types.ts                # Brief / Direction / EcomPlan / EcomPage / PosterCanvas
│   ├── platform-rules.ts            # 36 平台规则（与前端共用一份 JSON）
│   ├── capability-map.ts            # 场景 → 能力 id 映射（唯一维护点）
│   └── copy-guard.ts                # 高风险宣传词保守检查
└── infra/
    └── ecom.repository.ts           # EcomProject / EcomRound / EcomPage 持久化
```

**为什么复用 Agent 状态机而不是再造一个**：`agent-integration-design.md` 已经解决「clarify / handoff / plan / confirm / run / partial / cancel / 重启恢复 / 幂等」这些真正的难点。电商场景只是把 `PlanDraft` 换成更具体、面向页面排版的 `EcomPlan`。工程上可直接把 `AgentRun` / `AgentStep` 泛化为「编排运行」，或让电商复用同一套表加 `kind='ecommerce'` 字段——**建议复用同一套表**，用 `kind` 区分，避免两套状态机漂移。

### 5.3 `EcomPlan` 契约

```ts
interface Brief {
  category: string;
  confidence: number;
  material: string[];
  structure: string[];
  colorway: string[];
  surface: string;
  craft: string[];
  keywordsZh: string[];
  keywordsEn: string[];
  targetUser: string;
  usageScenes: string[];
  painPoints: string[];
  visualRisks: string[];   // 必须包含「未见事实待确认」
  textOnImage: string;
}

interface Direction {
  id: string;
  label: string;           // 白底合规主图 / 核心卖点特写 ...
  style: string;           // 纯白无缝 · 影棚光 · 平视全貌 ...
  why: string;
  aspectRatio: string;
  pages: number;
  needText: boolean;
  previewPrompt: string;
}

interface EcomPlan {
  title: string;
  platform: string;         // 平台 id，规则由 platform-rules 决定
  language: string;
  directionId: string;
  styleLock: StyleLockDraft; // 复用 agent 文档的 promptPrefix/params/assetRefs
  pages: EcomPage[];
  notes?: string[];
}

interface EcomPage {
  index: number;            // 阅读顺序，不是画布坐标
  role: EcomPageRole;       // hero/selling/scene/detail/dimension/compare/package/trust/aplus*/...
  title: string;
  goal: string;
  shot: string;
  textZone: 'none' | 'left' | 'right' | 'top' | 'bottom';
  mustShow: string[];
  avoid: string[];
  headline?: string;
  subline?: string;
  bullets?: string[];
  aspectRatio: string;
  needText: boolean;
  // 服务端填充，LLM 不得填：
  capability: string;       // 来自 capability-map（场景→能力）
  modelKey: string;         // 由 CatalogService 选定
  inputRefs: string[];      // asset:A1 ...
  imagePrompt: string;      // 由提示词编译产生，不是模型给出
  negativePrompt?: string;
}
```

**硬限制（服务端执行，不能只靠提示词）**：

- 单套 ≤ 15 页；`detail_image` 走既有 1–10 模块上限。
- 每页 `capability` 必须存在、`mode !== 'planned'`、`runtime.effective === 'remote'`。
- `modelKey` 由服务端从 `CatalogService.publicGroups(access, capability, intent)` 选定，**LLM 不选模型**。
- `inputRefs` 只能引用当前用户已上传素材或更早步骤产出，服务端二次校验 `ownerId + projectId`。
- 平台规则注入的「主图禁文字 / 白底 / 商品占比」是硬约束；`ForbidTextOnMain` 时对 hero 页强制 `needText=false` 并清空文案。
- 计划 JSON ≤ 32 KB、描述 ≤ 4000 字、商品图 1–5 张、每张 ≤ 10 MB，超出直接判失败不落库（沿用上游校验口径 `ecommerce_agent.go:40`）。

### 5.4 能力映射（唯一维护点）

`domain/capability-map.ts`：

```ts
// 场景/页面角色 → 本仓已存在的能力 id（不新建电商专用能力）
export const SCENE_CAPABILITY = {
  white_main:      'main_image',      // 白底主图
  detail_set:      'detail_image',    // 详情套图（复用 16 模块 outputPlan）
  sku_matrix:      'sku_image',       // SKU / 多色矩阵
  lifestyle:       'free_create',     // 自由创作 / 场景图
  multi_angle:     'multi_fusion',    // 多图融合 / 多角度
  carousel:        'shoppable_carousel',
  retouch:         'enhance',         // 后续修图
  matting:         'matting',
} as const;
```

- 页面「这次做什么」只展示 `runtime.effective === 'remote'` 的场景，无线路场景在卡片内说明原因并禁用。
- **不新增能力**是本方案与画布 M3（新增 `canvas_image/text/video/audio`）的关键区别：电商 Agent 在 P0 完全复用现有 17 项能力。

### 5.5 计费与执行

- 规划阶段不扣费、不建任务（识别/方向/策划三段 LLM 走 `TextToolService`，`billable=false`，写 `ApiCallLog` 带 `ecommerceRunId`）。
- 计划卡逐个能力用 `QuoteService.quoteCapability(access, capability, modelKey, intent)` 报价，按 `outputPlan(params).length` 求和，展示每页小计与合计 + 当前余额。
- 确认后逐页 `GenerateService.createTask`，`idempotencyKey = ecom:<runId>:<pageIndex>:<attempt>`。
- `detail_image` / `shoppable_carousel` 声明了 `outputPlan`，一步拆 N 个任务、共享 `batchId`，`EcomPage` 必须存 `taskIds / batchId / outputAssetIds`，不能只存单 `taskId`（与 agent 文档 §5.3 一致）。
- 失败/取消按快照退款；余额不足整批回滚转 `partial`；单张重试走 `createTask` 重新计费，**不复用后台 `retryTask`**（那是免费运维语义）。

---

## 6. 海报画布（PosterCanvas）

### 6.1 定位

海报画布回答「这套详情图按阅读顺序拼起来长什么样」，是**派生投影**，不是新的编辑事实源：

- 默认由 `poster-composer.service.ts` 从 `EcomPlan` + 已完成页图片**确定性生成**，同一输入永远得到同一输出。
- **不落库**（或只作为运行快照缓存），不建画布表，不进 `CanvasProject`。
- 用户要真正自由排版，点「在画布中继续编辑」进入无限画布（§7），那里才是有的事实源。

### 6.2 数据协议

沿用上游 `PosterCanvas`（`contract.go:115`），字段收敛到本仓需要的最小集：

```ts
interface PosterCanvas {
  version: '1.0.0';
  width: number;            // 固定 1200，纵向延伸
  height: number;
  background: string;       // token 引用，不写裸 hex
  objects: PosterObject[];  // rect | image | text，坐标整数
  meta: { platform: string; pageCount: number; successPages: number };
}
```

- 每页先放页面底矩形 + 图片；`needText && !(hero && ForbidTextOnMain)` 且有 headline 时，才叠 scrim + headline/subline/bullets（与 `BuildCanvas` 一致）。
- 渲染用 **DOM 世界层 + SVG**：图片是 `<img>`，文案是可编辑的 contenteditable，scrim 是半透明 `<rect>`。**不引入 Fabric / Konva / tldraw**，避免为一个只读派生视图背一个画布引擎。

### 6.3 与「无限画布」的边界

| 维度 | 海报画布 | 无限画布 |
| --- | --- | --- |
| 目的 | 看这套图拼起来的样子、导出长图 | 自由创作、多模态节点、协作 |
| 事实源 | `EcomPlan` 派生 | `CanvasProject.payload` |
| 数据表 | 无（或运行快照缓存） | 7 张画布表 |
| 引擎 | DOM + SVG | `lib/canvas` 全量移植 |
| 编辑 | 改文案、调页序、删页（改计划后重生） | 节点/连线/图层/分镜 |
| 排期 | 本批 P0/P1 | M0–M7 独立前置（Postgres+Redis） |

---

## 7. 无限画布接入（桥梁，不重做画布）

无限画布本身按 `canvas-port-design.md` 全量移植，本方案只定义**两个方向的桥梁**，且都用显式用户动作触发，不做隐式同步：

### 7.1 电商 → 画布：物化（Materialize）

用户在一套图完成后点「在画布中继续编辑」：

1. 服务端创建（或复用）一个 `origin='canvas'` 的隐藏项目（画布文档 §4 已定义 `Project.origin`）。
2. 把 `EcomPlan` 的每页物化为画布节点：每页一个 `image` 节点（`metadata.storageKey` 指向已生成的 `Asset`）+ 可选 `text` 节点（headline/bullets）；页间按阅读顺序建纵向连线，或放入一个 `frame` 分组。
3. 节点 `metadata` 记录 `sourceEcomRunId` / `sourcePageIndex` 以便追溯，但**不把 Agent 字段塞进 payload 顶层白名单之外**。
4. 物化是一次 `create_canvas` + N 个 `create_node` + 连线 operations，走唯一写入口 `PATCH /operations`，**服务端受信任路径**（跳过客户端媒体归属校验，但仍校验 asset 归属与 revision CAS）。

### 7.2 画布 → 电商：采纳（Adopt）

用户在画布上选中图片/视频节点，点「采用为电商素材」：

1. 校验节点媒体是当前用户 `status='visible'` 的 `Asset`。
2. 写入电商项目的参考素材 / 产出候选（不复制文件，仅登记引用）。
3. 电商侧把它作为下一轮 `inputRefs` 或直接作为某页产出候选。

### 7.3 什么时候做

- **P1 只做物化（电商→画布）**，且要求无限画布 M1（文档内核）已就绪，否则无法写节点。
- **采纳（画布→电商）放 P2**，依赖画布已有稳定选中与节点媒体读取。
- 两个桥梁都**不影响**电商 Agent P0 上线，也不阻塞画布自己的里程碑。

---

## 8. 画布 Agent 工具层（契约先行）

无限画布的 Agent 在 `canvas-port-design.md` 排 M6，但工具白名单与审批契约应**先行定义**，避免 M6 时和电商 Agent 的工具集打架。

### 8.1 工具白名单（照搬上游结论，落到本仓 operations）

| 工具 | 参数 | 服务端校验 | 是否需审批 |
| --- | --- | --- | --- |
| `canvas_read` | `{ canvasId, nodeTypes?, limit }` | 归属 + 只读 | 否 |
| `canvas_apply_ops` | `{ snapshotHash, ops: [{type, ...}] }` | 快照哈希 + 归属 + 节点/连线约束 | 是（写） |
| `node_create` / `node_patch` | 显式字段 | 同上；禁止任意 metadata/URL/删除 | 是 |
| `edge_create` | `{fromNodeId, toNodeId}` | 连线必须满足节点类型输入约束 | 是 |
| `generation_request` | `{ nodeId, capability, modelKey?, params }` | 走 `createTask`；预算+配额 | 是 |
| `memory_update` | `{ scope, patch }` | 用户级长期记忆；可撤销 | 视设置 |

- **不提供**：shell / 文件系统 / 任意 HTTP / 浏览器 / 代码执行 / 任意删除。
- 工具定义与执行绑定在装配期一一对应，缺绑定直接启动失败（照搬 `cloud_agent_tool_registry.go` 的 `panic` 思路，改成 `assert`）。
- 只读模式（`permissionMode='read_only'`）只能读与规划，写操作被拒。

### 8.2 审批与快照哈希

- 写操作前算 before/after 文档摘要（复用画布 §6.3 的 canonical JSON，带 `v1` 前缀）。
- `RuntimePolicy` 决定自动执行或人工审批；审批卡展示目标节点、类型、修改字段、名称变化、连线两端（照搬上游审批预览）。
- 通过后带 `snapshotHash` 写回；哈希不匹配则拒绝，要求 Agent 重读（防止覆盖用户已改内容）。
- Agent 的生成步骤与电商 Agent 共用同一套 `QuoteService` 预算校验，禁止 Agent 绕过 `GenerateService`。

---

## 9. 数据模型

**原则**：电商复用 Agent 表（加 `kind`），海报画布不落库，无限画布用既有 7 张表，桥梁只用关联字段。

### 9.1 电商复用 Agent 表

不新建 `EcommerceProject / EcommercePage` 这种与 `AgentSession/Step` 平行的表。按 agent 文档 §9：

- `AgentSession` 增加 `kind String @default('agent')`（`'agent' | 'ecommerce'`）与可选 `ecommerceMeta String?`（平台、语言、当前商品 id、画布关联）。
- `AgentRun.plan` 存 `EcomPlan` JSON（与通用 `PlanDraft` 同列，按 `kind` 解释）。
- `AgentStep` 已是「一步可能多任务」，电商一页正好一步；`primaryTaskId / taskIds / batchId / outputAssetIds` 直接复用。
- 商品记忆不新开表：`EcommerceProduct` 若要持久化「同一商品」身份，用一张小表 `EcomProduct { id, ownerId, fingerprint(参考图集合哈希), title, createdAt }`，跨会话按参考图交集关联（上游 `ecommerce_rounds.go` 的判定），不把历史文案当新规格证据。

### 9.2 平台规则

- 单一事实源：`backend/src/ecommerce/domain/platform-rules.ts`（或共用 JSON），后端注入提示词、前端渲染规则卡都读同一份。
- 每条记录带 `status: 'verified' | 'partial' | 'unverified'`、`source`、`checkedAt`、`scope`；**未核实资料不能宣称平台审核通过**（上游 §资料状态口径）。

### 9.3 画布桥梁

- 物化用 `CanvasProject.projectId → Project{origin:'canvas'}`；节点 `metadata.sourceEcomRunId / sourcePageIndex`。
- 采纳只登记素材引用，不新增表。

---

## 10. 接口

### 10.1 电商接口

| 方法 | 路径 | 用途 | 鉴权 |
| --- | --- | --- | --- |
| GET | `/api/v1/ecommerce/status` | 是否开放、缺什么配置、降级原因 | 否 |
| POST | `/api/v1/ecommerce/sessions` | 新建创作会话（绑定项目） | 是 |
| GET | `/api/v1/ecommerce/sessions` | 分页会话/商品历史 | 是 |
| GET | `/api/v1/ecommerce/sessions/:id` | 会话、最近方案、批次结果 | 是 |
| POST | `/api/v1/ecommerce/sessions/:id/analyze` | 商品图 → Brief + 4 方向（可返回 POST SSE 或普通 JSON） | 是 |
| POST | `/api/v1/ecommerce/sessions/:id/plans` | 选方向 → `EcomPlan` | 是 |
| POST | `/api/v1/ecommerce/runs/:id/confirm` | 确认并逐页出图，返回 SSE | 是 |
| POST | `/api/v1/ecommerce/runs/:id/cancel` | 停止后续页 | 是 |
| POST | `/api/v1/ecommerce/steps/:id/retry` | 单页重试 | 是 |
| GET | `/api/v1/ecommerce/runs/:id` | 运行快照（断线/轮询兜底） | 是 |
| GET | `/api/v1/ecommerce/runs/:id/poster-canvas` | 海报画布投影 | 是 |
| POST | `/api/v1/ecommerce/runs/:id/materialize` | 物化为画布（可选，课程 P1） | 是 |

- 普通接口走 `{ code, data, message }` 信封；SSE 用 `@Res()` 直写，不用信封（与 agent 文档 §8.1 一致）。
- 错误码占用 `424xx` 段（与 `422xx` 生成、`423xx` 画布分开），例：`42401` 商品图不合法、`42402` 平台不支持、`42403` 页数越界、`42404` 计划校验失败、`42405` 商品图与历史不匹配。

### 10.2 画布桥梁接口

物化与采纳挂在画布既有接口上，不新增平行写入口：

- 物化 = 一次 `POST /canvas-projects`（或复用）+ `PATCH /canvas-projects/:id/operations`（`create_node` / `create_connection`），走服务端受信任路径。
- 采纳 = 电商侧 `POST /ecommerce/sessions/:id/assets`（登记引用），不写画布表。

---

## 11. 前端实现要点

- **模块分层**：`pages/ecommerce/` 按 8 文件约定；纯逻辑（flow、price 汇总、页序）进 `utils.ts` 可测。
- **组件取件**：C 端只用 `src/ui`；新增缺件（`command` / `resizable` / `scroll-area` / `toggle-group`）按 shadcn 流程补，跑 `post-shadcn.mjs`。
- **海报画布渲染**：DOM + SVG；文案可直接改（contenteditable），改完**回到计划**再重生，不做自由拖拽（自由拖拽属于无限画布）。
- **状态**：页面状态用 React Context + 局部 state（与现有 C 端一致）；**不引入 zustand**（zustand 只在无限画布域按画布文档启用）。
- **SSE**：`fetch + ReadableStream`，不用 `EventSource`（不能带 Authorization 头）；断线后 `GET /runs/:id` 对齐快照。
- **路由**：`/ecommerce` 进 `Shell()` 的 `Routes`（有 `AppLayout`）；`/ecommerce/shared/:token`（若要公开只读）用裸外壳。`/canvas/:id` 按画布文档进裸外壳，不与电商同壳。
- **全站约束**：最小字号 12px、只用 token、无裸 hex、后台不做移动端、C 端路由公开可浏览但写入唤起登录。

---

## 12. 后台管理

新增 `PERMISSIONS`：`ecommerce.read` / `ecommerce.write` / `ecommerce.knowledge`。

`adminNav.ts` 新增分组「电商」：

| 路径 | 页面 | 权限 |
| --- | --- | --- |
| `/admin/ecommerce` | 电商创作设置：开关、阶段模型（识别/策划）、降级 | `ecommerce.read` / `.write` |
| `/admin/ecommerce/platforms` | 平台规则库：36 平台状态、来源、待核实范围、启停 | `ecommerce.knowledge` |
| `/admin/ecommerce/runs` | 运行记录：会话/运行/步骤、失败码、成本 | `ecommerce.read` |

设置项进 `SETTING_DEFS`（不打 env）：`ecommerce.enabled`、`ecommerce.analyzeModelKey`、`ecommerce.planModelKey`、`ecommerce.maxPages`、`ecommerce.copyGuardEnabled`。

后台规则页必须如实标注「已核实 / 部分核对 / 待核实」，未核实条目不能显示成合规保证（沿用上游与 `docs/error-copy.md` 口径）。

---

## 13. 批次与里程碑

假设单人全栈，按「不绑死画布」拆批：

| 批次 | 内容 | 依赖 | 预估 |
| --- | --- | --- | --- |
| **E0 契约** | `EcomPlan`/`Brief`/`Direction`/`PosterCanvas` 类型、平台规则数据、能力映射、错误码段、前后端契约卡 | 无 | 3–5 天 |
| **E1 分析** | `ProductAnalyzer`（`TextToolService` + 视觉）+ 4 方向 + `/ecommerce` 右栏与方向卡 + `status` 降级 | E0 | 1–2 周 |
| **E2 策划** | `PlanBuilder` + `PlanValidator` + 计划审阅页 + 报价卡 | E1 | 1–2 周 |
| **E3 执行** | `PageExecutor` 逐页 `createTask` + 批次聚合 + 单页重试 + SSE + 海报画布 | E2 | 2 周 |
| **E4 后台** | 设置页、规则库、运行记录、权限与菜单 | E3 | 1 周 |
| **P1 海报导出/视频** | 导出长图、单图转视频、跨商品记忆 | E3 | 1 周 |
| **C1 物化桥梁** | 电商套图 → 画布节点（需无限画布 M1） | 画布 M1 | 1 周 |
| **C2 采纳桥梁** | 画布节点 → 电商素材（需画布选中/媒体读取） | 画布 M2+ | 0.5–1 周 |
| **M6 Agent 工具** | 画布 Agent 工具白名单、审批、快照哈希（契约在 E0 定义） | 画布 M1–M4 | 按画布排期 |

**关键结论**：E0–E4 + P1 完全**不依赖无限画布**，可先上线；C1/C2 与画布 Agent 依赖画布的 PostgreSQL+Redis 前置（M0），按画布里程碑推进。

---

## 14. 验收

### 14.1 电商 Agent

| 编号 | 场景 | 判定 |
| --- | --- | --- |
| EC-01 | 上传 3 张商品图 + 「做一套小红书主图+详情+SKU」 | 产出 `Brief` + 4 个合法方向，无任务、无扣费 |
| EC-02 | 缺商品图 / 描述为空 | clarify 或明确缺项提示，不建任务 |
| EC-03 | 模型编造能力/参数/平台 | `PlanValidator` 拒绝，不落库、不扣费 |
| EC-04 | 确认计划 | 每页建 `GenerationTask`（多产出页为一批），产出进「我的作品」 |
| EC-05 | 详情套图 6 模块 | `detail_image` 一步 6 个任务、共享 `batchId`、部分失败单独退款 |
| EC-06 | 平台 `ForbidTextOnMain` | hero 页强制无文案，海报画布不叠文字 |
| EC-07 | 主图带文字 / 高风险词 | `copy-guard` 保守拦截或标注，不放行虚假宣传 |
| EC-08 | 余额不足 | 当前页整批回滚、停后续、转 `partial`、给充值入口 |
| EC-09 | 单页重试 | 只重建该页失败任务，成功页不重复扣费 |
| EC-10 | 预估与账单一致 | 计划卡合计 = 实扣合计（含分组倍率与多产出张数） |
| EC-11 | LLM 通道停用 | `/ecommerce/status` 降级为手动能力选择，不 5xx、不白屏 |
| EC-12 | 越权素材/项目 | 403/404，不泄露存在性 |
| EC-13 | 断线重进 | 快照与后台一致；SSE 断 ≠ 取消任务 |
| EC-14 | 平台规则未核实 | 页面显示「待核实」，不宣称平台审核通过 |

### 14.2 海报画布与桥梁

| 编号 | 场景 | 判定 |
| --- | --- | --- |
| PC-01 | 同一 `EcomPlan` 生成两次 | 海报画布逐字节相同（确定性投影） |
| PC-02 | 页面顺序改后重生 | 海报按新阅读顺序排列，未生成的页显示占位 |
| PC-03 | 物化为画布 | 产生 `origin='canvas'` 隐藏项目 + 节点/连线；`sourceEcomRunId` 可追溯；不污染 `payload` 顶层 |
| PC-04 | 画布改图后采纳 | 登记为电商素材引用，不复制文件；归属校验通过 |
| PC-05 | 画布有活跃租约时物化 | 按画布 §7 租约规则处理，不抢用户编辑 |

### 14.3 画布 Agent

| 编号 | 场景 | 判定 |
| --- | --- | --- |
| CA-01 | Agent 输出非法连线（跨类型） | 拒绝并回可读原因，模型自行修正，不写入 |
| CA-02 | Agent 写操作未审批 | 停在审批，不写库 |
| CA-03 | 快照哈希过期 | 拒绝写入，要求重读，不覆盖用户已改内容 |
| CA-04 | 只读模式 | 写工具不可用 |
| CA-05 | Agent 触发生成 | 走 `createTask`，预算/配额校验，不绕过计费 |

### 14.4 测试层与闸口

- 单元：`PlanValidator`、`capability-map`、`copy-guard`、`resolveCommerceFlow`、`poster-composer`（确定性）、画布工具 schema 与绑定完整性。
- 集成：假文本上游 + 假生成任务，覆盖分析→策划→确认→失败→重试→恢复。
- 覆盖：遍历 `SCENE_CAPABILITY` 每项都能生成可校验的最小 `EcomPage` 或显式不可用说明；断言 `effective !== 'remote'` 的场景不出现。
- 回归：`/generate`、`/tasks`、`/capabilities`、`/works`、现有工具页行为不变。
- 闸口命令见 `docs/testing.md` §3；证据标准见 `AGENTS.md` §7。

---

## 15. 风险与待决

| 风险 | 影响 | 对策 |
| --- | --- | --- |
| 电商与通用 Agent 两套状态机漂移 | 恢复/幂等/取消行为不一致 | 复用 `AgentSession/Run/Step` 加 `kind`，不另建 |
| 海报画布被误当成编辑事实源 | 用户改文案后两处不一致 | 明确定位为派生投影；自由编辑进无限画布 |
| 平台规则被当作合规保证 | 商家上架被拒、法务风险 | 状态分级 + 「待核实」明示 + 保守文案检查 |
| LLM 编造商品事实（参数/功效/认证） | 虚假宣传 | `Brief.visualRisks` 强制含待确认；文案闭集；`copy-guard` |
| 物化覆盖用户画布编辑 | 用户改动丢失 | 只新增节点、不改已存在节点；revision CAS |
| 无限画布 M0 未完成却先做桥梁 | 无 Postgres/Redis，无法写节点 | 桥梁排到画布 M1 后；电商 P0 不依赖画布 |
| 参照项目 Fabric/旧 UI 被误引入 | 违反前端硬约束 | C 端只用 `src/ui`；海报画布 DOM+SVG |
| 词库被当成完整禁词表 | 漏检导致违规 | 文档明示是保守检查，不是全平台官方禁词 |

**待产品确认**：

1. 电商 Agent 是否复用 `/agent` 的会话表（建议是，加 `kind`），还是独立会话列表入口？
2. 海报画布是否需要「导出长图」的像素尺寸档位与平台规格（当前只在提示词注入平台成品宽度）。
3. 画布桥梁的「采纳」是否需要把画布产物自动进入电商「我的作品」，还是只成为参考素材？
4. 平台规则首批是否只上线国内 + 跨境高频（淘宝/天猫/京东/拼多多/抖音/小红书/Amazon/Temu/SHEIN/Shopee/TikTok/Shopify），其余标待核实？
5. 无限画布是否仍按原计划 M0–M7 全量交付，还是先做「仅电商套图可物化」的最小画布？

---

## 16. 第一批可执行任务

1. 写 `docs/ecommerce-agent-contract.md` 或直接在 `docs/api-contract.md` 增补 `424xx` 错误码与 `EcomPlan` 字段（E0 契约卡）。
2. 落 `backend/src/ecommerce/domain/{ecom.types,platform-rules,capability-map,copy-guard}.ts`，补单元测试（不接模型）。
3. 落 `ProductAnalyzer` + `/ecommerce/status` + `/sessions/:id/analyze`，用假文本上游做集成测试。
4. 前端 `pages/ecommerce` 骨架：右栏场景联动 + 方向卡 + 降级空态，用 mock 方向数据跑通交互。
5. `PlanValidator` + 报价卡（`QuoteService`）+ 计划审阅页。
6. `PageExecutor` 接 `GenerateService`，跑通「一套详情图 6 模块」端到端，含失败退款与单页重试。
7. 海报画布投影 + 确定性测试。
8. 后台设置页、平台规则库、运行记录 + 权限。