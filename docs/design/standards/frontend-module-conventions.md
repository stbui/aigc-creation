# 前端功能目录分层约定

状态：现行（与 `frontend/src/pages/admin/channels/`、`frontend/src/pages/admin/payments/`、
`frontend/src/pages/admin/credits/`、`frontend/src/pages/admin/tasks/`、
`frontend/src/pages/admin/orders/`、`frontend/src/pages/admin/users/`、
`frontend/src/pages/admin/storage/`、`frontend/src/pages/admin/settings/`、`frontend/src/pages/admin/model-calls/`、
`frontend/src/pages/admin/email/`、
`frontend/src/pages/admin/assets/`、`frontend/src/pages/admin/tickets/`、
`frontend/src/pages/admin/capabilities/`、`frontend/src/pages/admin/plugins/`、
`frontend/src/pages/admin/coupons/`、`frontend/src/pages/admin/aigc-label/`、
`frontend/src/pages/admin/billing-orders/`、`frontend/src/pages/admin/campaigns/`、
`frontend/src/pages/admin/user-groups/`、`frontend/src/pages/admin/membership-plans/`、
`frontend/src/pages/admin/products/`、`frontend/src/pages/admin/backups/`、`frontend/src/pages/product-detail/`、`frontend/src/pages/product-kit/`、`frontend/src/pages/viral-clone/`、`frontend/src/pages/creative-image/`、`frontend/src/pages/product-sku/`、`frontend/src/pages/local-redraw/`、`frontend/src/pages/background-remove/`、`frontend/src/pages/watermark-remove/`、`frontend/src/pages/product-retouch/`、`frontend/src/pages/image-translate/`、`frontend/src/pages/image-expand/`、`frontend/src/pages/product-recolor/`、`frontend/src/pages/rotate-angle/`、`frontend/src/pages/multi-image-fusion/`、`frontend/src/pages/landing/`、
`frontend/src/pages/shoppable-carousel/`、`frontend/src/pages/template/`、
`frontend/src/pages/library/`、`frontend/src/pages/works/`、
`frontend/src/pages/invitations/`、`frontend/src/pages/account/`、
`frontend/src/pages/stats/`、`frontend/src/pages/credits/`、
`frontend/src/pages/packages/`、`frontend/src/pages/mobile-upload/`、
`frontend/src/pages/tool/`、
`frontend/src/pages/sitemap/`、`frontend/src/pages/qr-login/`、
`frontend/src/pages/checkout/`、`frontend/src/pages/orders/`、
`frontend/src/pages/tickets/`、`frontend/src/pages/workbench/` 同步维护）。

清单表示**该目录适用本约定**，不代表已达到收敛标准：8 入口是否齐备、
`radar-admin.css` 是否只被引入一次、非入口文件是否零外部直连，以目录实际为准。
后台侧已逐目录校正至达标的（25 个，均满足 8 入口齐备、`radar-admin.css` 只引入 1 次、
非入口文件零外部直连）：

- 首批：`users/`、`storage/`、`settings/`、`payments/`、`model-calls/`、`email/`、
  `channels/`、`tasks/`
- 第二批：`aigc-label/`、`assets/`、`capabilities/`、`orders/`、`plugins/`、
  `billing-orders/`、`tickets/`、`products/`、`backups/`、`membership-plans/`、
  `templates/`、`prompts/`、`credits/`、`campaigns/`、`coupons/`、`user-groups/`、`marketing-rules/`

后台侧尚未达标、仍待收敛的：`dashboard/`、`payment-rules/`、`layout-parts/`、
`alerts/`、`invoices/`、`notifications/`、`retention/`、`scheduler/`、`finance/`、
`roles/`。

适用于 `frontend/src/pages/**` 下**多文件**的功能目录。单文件页面不强制套用；
当页面长到需要拆分时，按本约定落位。参考实现见
[`frontend/src/pages/admin/channels/`](../../../frontend/src/pages/admin/channels/)、
[`frontend/src/pages/admin/payments/`](../../../frontend/src/pages/admin/payments/)（后台；
后者是**多标签页**形态：`page.tsx` 只做标签切换与 URL 同步，每个标签各自
一个 `<业务组件>.tsx`，状态文案与动作判定放在 `constants.ts`，金额/积分等
展示函数放在 `utils.ts`）
与 [`frontend/src/pages/product-detail/`](../../../frontend/src/pages/product-detail/)、
[`frontend/src/pages/product-kit/`](../../../frontend/src/pages/product-kit/)、
[`frontend/src/pages/viral-clone/`](../../../frontend/src/pages/viral-clone/)、
[`frontend/src/pages/creative-image/`](../../../frontend/src/pages/creative-image/)、
[`frontend/src/pages/product-sku/`](../../../frontend/src/pages/product-sku/)、
[`frontend/src/pages/local-redraw/`](../../../frontend/src/pages/local-redraw/)、
[`frontend/src/pages/background-remove/`](../../../frontend/src/pages/background-remove/)、
[`frontend/src/pages/watermark-remove/`](../../../frontend/src/pages/watermark-remove/)、
[`frontend/src/pages/product-retouch/`](../../../frontend/src/pages/product-retouch/)、
[`frontend/src/pages/image-translate/`](../../../frontend/src/pages/image-translate/)、
[`frontend/src/pages/image-expand/`](../../../frontend/src/pages/image-expand/)、
[`frontend/src/pages/product-recolor/`](../../../frontend/src/pages/product-recolor/)、
[`frontend/src/pages/rotate-angle/`](../../../frontend/src/pages/rotate-angle/)、
[`frontend/src/pages/multi-image-fusion/`](../../../frontend/src/pages/multi-image-fusion/)、
[`frontend/src/pages/landing/`](../../../frontend/src/pages/landing/)、
[`frontend/src/pages/library/`](../../../frontend/src/pages/library/)、
[`frontend/src/pages/works/`](../../../frontend/src/pages/works/)、
[`frontend/src/pages/invitations/`](../../../frontend/src/pages/invitations/)、
[`frontend/src/pages/account/`](../../../frontend/src/pages/account/)、
[`frontend/src/pages/checkout/`](../../../frontend/src/pages/checkout/)（C 端）。

## 1. 目录形态

```
pages/admin/channels/
├── index.ts          # 对外唯一出口
├── page.tsx          # 页面编排与写操作
├── components.ts     # 外部 UI 控件入口（唯一）
├── api.ts            # 外部接口入口（唯一）+ 本目录取数组合
├── hooks.ts          # 外部 hook 入口（唯一）+ 本目录 hooks
├── utils.ts          # 外部工具入口（唯一）+ 本目录纯函数
├── constants.ts      # 常量、类型、默认值
├── types.ts          # 外部类型入口（可选；目录内有跨模块类型时才有）
├── style.css         # 页面专属样式（可选，仅本页加载；见下方「页面 CSS 归属」）
├── <业务组件>.tsx     # 本目录自己的板块组件
└── __tests__/        # 与实现同目录的 Vitest 用例
```

文件名固定小写的有 8 个：`index.ts` / `page.tsx` / `components.ts` / `api.ts` /
`hooks.ts` / `utils.ts` / `constants.ts` / `style.css`。另有一个**可选**入口
`types.ts`：目录里有跨模块类型（`src/types/*`）引用时建它，作为本目录的唯一类型来源，
见 §2、§3。业务组件用 `PascalCase.tsx`，文件名即组件名。

### 板块视图与数据 hook 命名

一个路由下的页面按「视图 + 数据 hook」拆。视图名固定这五个，文件名即组件名：

| 文件 | 承载 | 对应数据 hook |
| --- | --- | --- |
| `ListView.tsx` | 列表展示（表格、批量条、分页） | `useList.ts` → `useList()` |
| `FiltersView.tsx` | 筛选条件（草稿输入 + 已生效条件回显） | 由 `useList` 一并提供 |
| `ShowView.tsx` | 详情（单条记录的全部字段与动作入口） | `useOne.ts` → `useOne()` |
| `CreateView.tsx` | 新增表单 | `useCreate.ts` → `useCreate()` |
| `EditView.tsx` | 编辑表单 | `useUpdate.ts` → `useUpdate()` |

删除按条数分两个 hook：`useDelete.ts`（单条）与 `useDeleteMany.ts`（批量勾选）。

**scheme 名是页面级别名，底层复用 `admin-ui/hooks` 的共享实现**，不重写取数、
竞态与失败语义：

| scheme hook | 共享实现 | 共享实现负责什么 |
| --- | --- | --- |
| `useList` | `useAdminList` | 请求序号防竞态、失败不清空上一次数据、筛选变更重置页码 |
| `useOne` | `useAdminResource` | 同上，外加 `silent` 轮询不闪加载态 |
| 详情浮层内的单条取数 | `useDetailData`（经 `AdminDrawer` / `AdminModal`） | 关闭即清空、加载骨架、失败重试 |
| URL 同步 | `useAdminUrlFilterSync` / `useAdminDetailParam` | 只写已生效条件、`replace` 不压历史、保留他人写入的键 |
| 批量勾选裁剪 | `useSelectionPrune` | 选中集裁剪到当前可见行 |

页面 hook 只做「本域的字段形状 + 写操作编排」，把上面这些机制转出去。

三条落地约束：

- **只建页面实际有的**。账单页没有增删改（账单由系统生成，后台只做人工核对），
  就只落 `FiltersView` / `ListView` / `ShowView` + `useList`，不为凑齐五个文件
  造空壳。
- **`FiltersView` 不自己取数**：筛选草稿、已生效查询、URL 同步与 chips 全部由
  `useList` 提供，视图只受控输入并转发 `onApply` / `onReset`。拆成两个 hook 会
  让「草稿」与「已生效」分家，查询条件迟早对不上。
- **资金与状态机动作不套 CRUD 名**。结算 / 退款 / 审批 / 启停这类「改的是状态而非
  字段」的写操作，保留领域名 hook（如 `useBillingActions.ts`），因为把它们叫
  `useUpdate` 会误导后来者以为可以改金额字段。CRUD 语义的表单写作用上表的 scheme 名。

存量目录（各页自定义 hook 名）**在轮到它迁移前保持原样**，不批量改名 —— 目录内
文件被 `__tests__` 与兄弟模块按名引用，一次性改名会把回归面铺满整个后台。迁移随
单次任务发生：改哪个目录，就把那个目录收敛到本表，并同步其测试的 import 路径。

`tasks/`、`model-calls/`、`notifications/`、`invoices/`、`products/`、
`prompts/`、`tickets/`、`assets/`、`credits/`、`coupons/`、`campaigns/`
自 2026-12-12 起取数改由 `@tanstack/react-query` 承担，作为迁移试点：`useList`
用 `useQuery` 直接持有取数（`constants.ts` 的 `*_QUERY_KEY` 是键根，已生效筛选
与页码进 key，草稿输入不进），详情与列表下挂的跨域取数同挂该键根，写操作后统一
`invalidateQueries` 失效；详情经 `queryClient.query()` 走缓存（`fetchQuery` 在 5.x
已弃用）。

未单独迁移的目录走 `admin-ui/hooks/useAdminList.ts` 的两个共享 hook，它们自同一
日起也由 react-query 承载：`useAdminList` 用 `useQuery` + `keepPreviousData`，已生效
参数与实例 id 进 key（草稿输入不进，参数相同的两个页面不共享缓存），`reload` 用
`invalidateQueries` 失效本实例；`useAdminResource` 的 `cacheKey` 成为缓存键的一部分、
`ttlMs` 落成 `staleTime`，`reload({ silent: true })` 期间不点亮加载态。两者返回形状
未变，页面无需改动；渲染到它们的测试要套 `TestQueryProvider`。

`api.ts` 是目录内唯一的取数来源，业务文件（含 `__tests__` 的 `vi.mock`）不直接
引用 `src/lib/*`。按「端点属于谁的域」分两类：

- **本页自己的域** → 在 `api.ts` 内用 `request`（文件下载用 `downloadFile`）落路径与
  查询串，不再套一层同名 `adminXxxApi`。已收口：`capabilities/`、`tickets/`、
  `finance/`、`projects/`、`roles/`、`templates/`、`performance/`、`aigc-label/`、
  `scheduler/`、`membership-plans/`、`credits/`、`storage/`、`plugins/`、
  `prompts/`、`backups/`、`oauth/`、`assets/`、`billing-orders/`、`notifications/`、
  `products/`、`retention/`、`settings/`、`user-groups/`、`users/`、`orders/`、
  `invoices/`、`payments/`、`tasks/`、`model-calls/`。
- **借用其他域的端点** → 属主页面已按上一条收口时，从**属主页面的 `api.ts`** 转入后
  原样转出（相对路径 `../<属主>/api`）；属主尚未收口或没有属主时才从 `src/lib/api`
  转入（如三页共用的 `marketingApi`）。两种情形都不在本页复写请求实现 —— 两页共用
  一个端点时，各自的页实现必然会漂移。

已知代价：`src/lib/api` 里的同名对象仍然保留（C 端、未迁移目录与旧测试还在用），
属主端点因此在 `lib` 与属主页面 `api.ts` 各有一份。除属主页面自己外，借用页一律经
属主页面转入：`tasks/` 取调用记录与生成账单（`model-calls/`、`billing-orders/`）、
`email/` `sms/` 取通知与系统设置、`payment-rules/` `scheduler/` 取系统设置、
`campaigns/` `coupons/` 取商品、`prompts/` `storage/` 取素材、`backups/` 取保留期
清理、`membership-plans/` 取用户分组、`user-groups/` 取渠道、`assets/` `credits/`
`projects/` 取用户。属主的导出名与本页语义不同时，在转出处用 `as` 改名
（`tasks/` 的 `getList as listModelCalls`），不改属主页的命名。仍直接从
`src/lib/api` 转入的只剩没有单一属主的：`marketingApi`（`campaigns/` `coupons/`
`marketing-rules/` 三页共用）、`adminApi`（后台核心，`dashboard/` `roles/` 用）、
`adminCapabilityModelsApi`（`capabilities/` 与 `channels/` 共用），以及
`channels/` 自己的渠道组接口（`adminChannelsApi` / `adminChannelModelsApi` /
`adminModelCommerceApi`，渠道域的实现尚未落进页面）。改这类端点时以**属主页面的
`api.ts`** 为准，并同步核对 `src/lib/api` 里那份；等端点只剩一个消费方、且属主已
本地化时，再从 `lib` 删掉重复定义。


### 页面 CSS 归属

- **只放本页独占的选择器**（如 `product-sku-*`、`smart-expand-*`、页面根类
  `.my-works-page`）。共享骨架（`.pk-workspace` / `.tool-*` 在
  `styles/tool-workspace.css`，C 端 UI 基线在 `styles/ui.css`）与全局
  设计令牌（`styles/tokens.css`）不搬进页面文件。
- **页面视觉落成 shadcn 组件，不是把 CSS 机械翻译成类名**：卡片 / 按钮 / 弹层 /
  列表 / 空态各自换成对应 shadcn 组合件（`Card` / `Button` / `Dialog` / `Sheet` /
  `Item` / `Empty` / `Alert` 等，统一从 `frontend/src/ui` 取）。shadcn 没有
  对应角色时，先在 `frontend/src/ui/primitives/` 封装语义组件（`TextAction` /
  `SegmentedControl` / `ImageUploadHeader` / `ImageUploadArea` / `ImageUploadPrompt` / `ImageUploadInput` / `ImageUploadTrigger` / `ImageUploadThumb` / `ImageUploadAddTile` / `ImageUploadLoading` / `ImageDropzone` / `IconInput` / `CharacterCountTextarea`），
  组件内部组合 shadcn 原子件，页面只使用语义组件，不在页里手写 class 拼控件外观。
  参照 `pages/product-sku/`：其 `pageClasses.ts` 只剩两栏列宽、窄屏设置条等**共享骨架覆盖**，
  组件相关的 `.sku-*` 选择器与 `--sku-*` 令牌已全部删除。
  营销首页 `pages/landing/` 是第二个参照。2026-12-12 首页改为**单屏游戏世界入口**
  「万象工坊 · 云上画境」（`.dream-gate-*` 选择器，占满一屏、无长页滚动、无顶部导航条、
  不显示品牌与「AI」字眼、只设计桌面端）：原 `.lp-*` / `.landing-*` / `.game-*` /
  `.xiyou-*` 控件皮肤与 `--lp-*` 令牌组已删除，页面 `style.css` 现承载整屏世界版面，
  颜色一律引组件层前缀 **`--fw-*`（首页奇境，定义在 `tokens.css` §3.10）**，半透明走
  `color-mix(in srgb, var(--fw-*) N%, transparent)`，页面内零裸 hex、零 `rgba` 字面、
  最小字号 12px；不得在页面 `:root` 重定义 `--brand` / `--on-brand` 等通用语义令牌。
  `ProtectedLink` 仍从 `components.ts` 取件。背景为原创水墨 SVG
  `public/landing/fantasy-world.svg`，不含第三方版权素材。
- 多文件目录用 `style.css`，由 `index.ts` 以 `import './style.css';` 引入；
  单文件页面用同名 `<PageName>.css`（如 `CreditsPage.tsx` + `CreditsPage.css`），
  在页面文件顶部引入。两者都随路由 chunk 懒加载，不要在组件里另行引入。
- **整页骨架没有手写 CSS 时不再建 `style.css`**。菜单注册名 → 场景网关 → 工作区
  这类两步流页面（`pages/multi-image-fusion/`）把几何类串放在 `page.tsx` 的文件级
  常量里；共用 `SplitPanel` 骨架的页面（`pages/background-remove/`、
  `pages/watermark-remove/`）把覆盖栅格的差异类串收进 `classes.ts` / `pageClasses.ts`，
  作为 `className` 传入
  （先例：`pages/product-sku/pageClasses.ts`、`pages/viral-clone/classes.ts`）。
  这类类串必须显式带 `!` 才能压过未分层的 `tool-workspace.css`；断点写
  `max-[901px]:`（= ≤900 闭区间），理由同 §1.2。页面内若仍有 e2e 依赖的
  `.background-source-row` 之类选择符，类名锚点原样保留，只换皮肤实现。
- 页面 CSS 在全局 CSS **之后**加载，同优先级规则会覆盖全局规则；迁移时不要
  把需要被全局规则兜底的选择器搬进来。
- `styles/global.css` 只是分层入口（`@layer` 顺序 + `@import`），不写具体规则：
  令牌进 `tokens.css`，基础元素、chrome 高度与通用工具类进 `base.css`，跨页工具皮肤进
  `tool-workspace.css`，`ui-*` 基线进 `ui.css`。新增页面专属规则直接写进
  对应目录的 `style.css` 或同名页面 CSS。
- 通用工具类只放 `base.css`，**类名必须带 `u-` 前缀**（`u-font-12` / `u-px-8` /
  `u-p-4`）。`base.css` 是未分层样式，会压过 Tailwind 的 `@layer utilities`；不带前缀
  会静默改写后台与 C 端 shadcn 组件里的同名类（`px-4` / `py-2` 等），且不报错。
  工具类只承载重复出现的字面间距 / 字号 / 尺寸，不替代语义类。
- 共享组件的样式放组件同名 CSS（`components/ImageLightbox.css` 等），由组件文件
  顶部 `import './<Component>.css';` 引入；被多个组件共用的类（如结果画廊的
  `fc-result-*`）放共用 CSS，由使用它的组件各自引入。
- 跨页面共享的域样式放 `styles/<域>.css`（如 `redraw.css` 给局部重绘 / 去水印，
  `product-detail-kit.css` 给功能示例面板），由相关页面入口或共享组件引入；
  不要再塞回 `global.css` 入口。

## 2. 每个入口的职责

| 文件 | 放什么 | 不放什么 |
| --- | --- | --- |
| `index.ts` | 目录对外导出 | 业务逻辑；内部文件互链 |
| `page.tsx` | 页面编排、路由级状态、写操作触发（提交 / 删除 / 启停的具体实现可按域落到本目录 hook 或独立 `useXxx.ts`） | 可复用的取数与纯函数 |
| `components.ts` | 从 `src/admin-ui` / `src/components` / `src/vendor` 转出的共享控件与类型 | 本目录自己的业务组件（会形成循环引用） |
| `api.ts` | 本目录取数的唯一入口：只被本目录消费的端点直接用 `request` 实现；跨页共用的端点对象与跨域接口从 `src/lib/api` 转入转出 | 组件、hook、纯函数 |
| `hooks.ts` | 从 `src/admin-ui/providers` / `src/context` / `src/hooks` / `src/components` 转出的 hook；本目录自有的数据 hook | 组件、接口实现 |
| `utils.ts` | 从 `src/lib/*` 转出的工具；本目录纯函数（不依赖 React） | 组件、hook、状态 |
| `constants.ts` | 选项表、默认值、草稿类型、健康汇总等结构类型 | 函数、请求、组件 |
| `types.ts`（可选） | 从 `src/types/*` 转出的跨模块类型；引用方在 3 个以上时才建 | 本目录自有的草稿 / 结构类型（留 `constants.ts`）；运行期值 |
| `<业务组件>.tsx` | 本目录独占的展示与交互；页面级板块按 §1「板块视图与数据 hook 命名」取 `ListView` / `FiltersView` / `ShowView` / `CreateView` / `EditView` | 外部依赖直连（走入口） |

各入口文件顶部写清职责与「新增引用时在这里补一行 re-export」。

目录已经承担页面标识，业务组件文件名不重复页面名：`watermark-remove/AnnotationPanel.tsx`
而不是 `watermark-remove/WatermarkRemoveAnnotationPanel.tsx`，`local-redraw/Stage.tsx`
而不是 `local-redraw/LocalRedrawStage.tsx`。导出符号沿用组件语义名，避免 `Card` /
`Image` 这类通用名进入调用方作用域。

## 3. 导入方向

目录内文件按类别从入口取，不直连外部目录：

```ts
import { Button, SelectBox, Panel } from './components';   // UI 控件
import { adminChannelsApi } from './api';                  // 后端接口
import { useToast, useChannelList } from './hooks';        // hook
import { priceOf, formatRate } from './utils';             // 纯函数 / src/lib 工具
import { EMPTY_CHANNEL_DRAFT, type ChannelDraft } from './constants'; // 常量与类型
import type { AdminChannelView } from './types';           // 跨模块类型（已建 types.ts 时）
```

- 不直接引 `src/admin-ui` / `src/components` / `src/vendor` / `src/context` /
  `src/hooks` / `src/lib`（只有入口文件可以）。
- `src/types/model` 是例外：纯类型模块，不产生运行期依赖，各文件直接
  `import type`，不必再包一层。**但目录一旦建了 `types.ts`，目录内文件就统一从
  `./types` 取**，不再直连 `src/types/*` —— 两套写法混用会出现同一类型两个来源。
- **第三方库（lucide-react / react-router-dom）不经入口转出** —— 它们不是本项目的
  共享控件，直接引即可（`channels/` 与 `product-detail/` 一致）。项目 UI 控件统一从
  `src/admin-ui/components/admin` 取件，不从模块入口再包一层。
- 入口之间是单向的：`utils` → `constants`；`hooks` → `api` / `constants`；
  `constants` → `components`（只取选项类型）。`types` 只转出外部类型、不依赖任何
  入口，可被所有入口与业务文件引用。业务组件与 `page` 可以依赖全部入口；
  `index` 只依赖 `page`。
- 目录内相对导入一律 `./X`；不使用 `../` 跳出目录（入口文件引外部时除外）。

## 4. 新增文件落位

| 要加的东西 | 放哪 |
| --- | --- |
| 只在本目录用的展示 / 交互 | 新建 `PascalCase.tsx` |
| 需要新的外部 UI 控件 | 先在 `components.ts` 补 re-export |
| 需要新的后端接口 | 先在 `api.ts` 实现（本目录独占）或补转出（跨页共用） |
| 需要新的外部 hook / provider | 先在 `hooks.ts` 补 re-export |
| 需要新的 `src/lib/*` 工具 | 先在 `utils.ts` 补 re-export |
| 新的常量、选项表、默认值、结构类型 | `constants.ts` |
| 新的 `src/types/*` 引用 | 先在 `types.ts` 补 re-export（没建就先建） |
| 新的纯函数（无 React） | `utils.ts` |
| 创作工具草稿 | `src/hooks/useToolDraft.ts` 按 Hook 实例创建 Zustand Store，页面经 `hooks.ts` 引入。可传 selector 订阅所需字段，组合字段用 `useShallow`。固定字段由初始化函数声明，函数式更新读取最新值。通用工具用同一份素材列表处理多选和提交。自由创作的独立订阅见下文。 |
| 素材库与作品多选 | `useSelection` 按页面隔离，卡片订阅自身 ID，批量操作区订阅数量，下载或移动时读取选中集合。 |
| 工作台统计 | `useOverview` 按登录会话管理加载与重试，账号、最近任务、数据面板各自订阅。 |
| 瞬时 UI 态 | 弹层开合、提交中、上传忙态、灯箱与预览下标只影响当下这次渲染，仍用 `useState`；草稿 store 只收需要跨子树共享、且随编辑频繁变化的表单值，素材与提交快照留在各自的取数 hook。 |
| 多组件共用的取数逻辑 | `hooks.ts`，或独立 `useXxx.ts` 只在本目录引用 |

### 后台页面宽度

后台页面根容器必须铺满 `.adm-content` 的可用宽度，**不设置页面级最大宽度**
（不在 `AdminPage` 上传入 `max-w-*`）。数据密集页需要利用横向空间，窄内容应
通过内部栅格、段落宽度或表格列宽自行组织，而不是把整页内容限宽居中。单元格
内用于截断文本的 `max-w-* truncate`、弹窗和抽屉的尺寸约束不受此规则影响。

## 5. 校验

- `frontend/src/test/namedImportAudit.ts` 是共用的对账实现（读源码核对具名导入，
  缺失名字在 Vite 下只会变成 `undefined`，表现为整块页面白屏，单文件转译与
  Vitest 都发现不了）。两侧用例：
  - `frontend/src/pages/admin/__tests__/modules.test.ts` —— 后台目录
    （`src/admin-ui` / `src/components/admin` / `src/pages/admin`）；
  - `frontend/src/pages/product-detail/__tests__/modules.test.ts` ——
    C 端详情图目录（`src/pages/product-detail` / `src/components` / `src/hooks` / `src/lib` /
    `src/context`；左栏 `LeftInputPane` 复用共享 `ProductFormSection` /
    `ToolGenerationSubmitBar` / `ToolTypeTabs`，右栏复用共享 `ToolBatchOutputPane`；
    包含模块多选保留 `SectionPicker`，AI 分析 / 生成设置 / 价签 / 幂等键走共享 hook）；
  - `frontend/src/pages/product-kit/__tests__/modules.test.ts` ——
    C 端主图目录（`src/pages/product-kit` / `src/components` / `src/hooks` / `src/lib` /
    `src/context`；左栏 `LeftInputPane` 复用共享 `ProductFormSection` /
    `ToolGenerationSubmitBar` / `ToolTypeTabs`，自定义配置保留 `VariantConfig`，
    右栏复用共享 `ToolBatchOutputPane`；批量提交保留 `useProductKitSubmit`）；
  - `frontend/src/pages/viral-clone/__tests__/modules.test.ts` ——
    C 端爆款复刻目录（`src/pages/viral-clone` / `src/components` / `src/hooks` / `src/lib` /
    `src/context`；左栏 `LeftInputPane` 复用共享 `ToolGenerationSubmitBar` /
    `ToolTypeTabs` / `ProductFieldsGrid`，右栏保留本页「商品图 → 参考图 → 生成图」对照
    `ResultList`；双图片位上传与素材库 / 手机定向回填落 `useViralCloneAssets`）；
  - `frontend/src/pages/creative-image/__tests__/modules.test.ts` ——
    C 端自由创作工作台目录（`src/pages/creative-image` / `src/components` /
    `src/hooks` / `src/lib` / `src/context`；页面按板块拆成 `LeftInputPane` /
    `RightOutputPane` 两栏，左栏再拆 `UploadSection`（原子缩略图
    `ReferenceThumb`）/ `PromptField`；提交区复用共享
    `ToolGenerationSubmitBar`，提示词放大复用共享 `ExpandTextModal`，上传 / 素材库 /
    手机回填 / 排序复用共享 `useImageUpload`；`hooks.ts` 的 `createCreationDraft` 为每个页面实例创建
    Zustand 草稿，输入栏与弹窗共享提示词、比例和画质，`page.tsx` 在提交时读取快照并负责删除操作）；
  - `frontend/src/pages/product-sku/__tests__/modules.test.ts` ——
    C 端商品 SKU 图目录（`src/pages/product-sku` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`；页面按板块拆成 `ProductSkuWorkspace`（两栏外壳，右栏页签
    `ProductSkuWorkspaceTabs` 在同一位置切换 `SkuResultPanel` 与 `SkuHistoryContent`）内的
    `ProductSkuTemplateCard`（空态由共享 `ImageUploadArea` 承载 / 已选态
    `ProductSkuTemplatePreview`）/ `ProductSkuStepsCard` / `ProductSkuListSection`，
    清单再拆行 `ProductSkuListItem` → 区域 `ProductSkuVariantRow`（参考图原子件
    `ProductSkuReferenceThumb` / `ProductSkuReferenceUploadButton`）；使用步骤文案落
    `constants.ts` 的 `SKU_STEPS`，历史恢复与变体更新落 `utils.ts`，打包下载落
    `hooks.ts` 的 `useSkuDownload`，草稿状态与清单编辑落 `useDraft.ts`（经 `hooks.ts`
    转出），素材库 / 手机定向回填复用共享 `useTargetedAssetPicker`；提交 / 历史恢复等
    跨模块写操作仍留在 `page.tsx`）；
  - `frontend/src/pages/local-redraw/__tests__/modules.test.ts` ——
    C 端局部重绘目录（`src/pages/local-redraw` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`，含本页画布组件 `MaskPainter` 与页面导入；画布舞台
    `LocalRedrawStage` 内含工具栏 `LocalRedrawToolbar` 与底部操作条
    `LocalRedrawCanvasFooter`，标注面板 `LocalRedrawAnnotationPanel` 逐条拆
    `LocalRedrawAnnotationItem`，另有历史栏 `LocalRedrawHistoryPane`、上传预览
    `LocalRedrawUploadPreview` 与空态 `LocalRedrawIntro`；展示组件只收 props，
    不读 context / 不直接取数；画布逻辑抽到 `useMaskPainter.ts`，`useMaskCache.ts` /
    `useRedrawSubmit.ts` 单独成文件，`useMaskSession` / `useAnnotations` /
    `useRedrawSettings` / `useRedrawHistory` 留在 `hooks.ts`，由 `useLocalRedraw`
    组合成 controller，`page.tsx` 只做组合）；
  - `frontend/src/pages/background-remove/__tests__/modules.test.ts` ——
    C 端一键抠图目录（`src/pages/background-remove` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`，含本页原图预览组件 `BackgroundSourcePreview` 与页面的导入；
    上传预览 `BackgroundRemoveUploadPreview`、空态 `BackgroundRemoveIntro`、结果面板
    `BackgroundResultPane` 与结果状态切换 `BackgroundRemoveResult` 为独立展示件；
    背景色 / 生成参数、图片位与灯箱状态拆到 `hooks.ts`，提交写操作在
    `useMattingSubmit.ts`，`page.tsx` 只做组合）；
  - `frontend/src/pages/watermark-remove/__tests__/modules.test.ts` ——
    C 端去除水印目录（`src/pages/watermark-remove` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`，含页面对 `WatermarkMaskEditor` 遮罩画布的导入；画布舞台
    `Stage` 内含工具栏 `Toolbar` 与底部操作条 `CanvasFooter`，水印标记面板
    `AnnotationPanel` 逐条拆 `AnnotationRow`，另有上传预览 `UploadPreview` 与空态
    `Intro`；遮罩 / 提交 / 删除等写操作仍留在 `page.tsx`）；
  - `frontend/src/pages/product-retouch/__tests__/modules.test.ts` ——
    C 端产品精修目录（`src/pages/product-retouch` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`）；
  - `frontend/src/pages/image-translate/__tests__/modules.test.ts` ——
    C 端图片翻译目录（`src/pages/image-translate` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`，含语言清单 `lib/optionSets` 的转出）；
  - `frontend/src/pages/image-expand/__tests__/modules.test.ts` ——
    C 端智能扩图目录（`src/pages/image-expand` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`，含 placement 几何 `lib/expandGeometry` 的转出）；
  - `frontend/src/pages/product-recolor/__tests__/modules.test.ts` ——
    C 端商品换色目录（`src/pages/product-recolor` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`）；
  - `frontend/src/pages/rotate-angle/__tests__/modules.test.ts` ——
    C 端旋转角度目录（`src/pages/rotate-angle` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`；设置卡 `RotateAngleSettingsCard` 内含模式页签
    `RotateAngleModeTabs`、可拖拽预览 `RotateAnglePreview`（主体舞台
    `RotateAngleSubjectStage` / 摄像头舞台 `RotateAngleCameraStage`）；默认角度与
    滑杆区间落 `constants.ts`，角度夹取与轨道投影落 `utils.ts`，角度状态与提交
    仍留在 `page.tsx`）；
  - `frontend/src/pages/multi-image-fusion/__tests__/modules.test.ts` ——
    C 端多图融合目录（`src/pages/multi-image-fusion` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`，含变体计费 `lib/multiFusionBilling` 与提示词工具文案
    `lib/promptToolMessages` 的转出；页面按板块拆成 `MultiFusionSceneGateway` /
    `MultiFusionEditorHeader` / `MultiFusionUploadCard` / `MultiFusionAnalysisCard` /
    `MultiFusionParameterCard` / `MultiFusionSubmitBar` / `MultiFusionResultPanel`
    七个展示块，块内再拆 `MultiFusionSlotActions` / `MultiFusionImageThumb`（上传卡，
    两个图位的隐藏 input、拖拽命中与 loading 由共享 `ImageUploadArea` 承担）、
    `MultiFusionOutputSettings`（高级设置浮层）、`MultiFusionResultStage`（结果舞台）；
    图位状态落 `useAssets.ts`（复用共享 `useTargetedAssetPicker`）、
    画面描述与 AI 分析落 `usePrompt.ts`、提交 / 轮询 / 超时重查落
    `useTask.ts`，三者经 `hooks.ts` 转出，`page.tsx` 只做两步流编排与价签换算）；
  - `frontend/src/pages/landing/__tests__/modules.test.ts` ——
    C 端营销首页目录（`src/pages/landing` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`；静态素材与案例清单落 `constants.ts`，去重与路径映射
    落 `utils.ts`，顶导自实现落 `Header.tsx`；页面按板块拆成 `LandingHero` /
    `LandingScenes` / `LandingTools` / `LandingFlow` / `LandingCases` /
    `LandingPackages`（三个页签分别 `LandingPlanGrid` / `LandingAddonGrid` /
    `LandingCampaignGrid`）/ `LandingFeatures` / `LandingCta` / `LandingFooter`；
    价目与活动取数落 `hooks.ts` 的 `useLandingCatalog`，可见能力过滤与页签状态
    仍留在 `page.tsx`）；
  - `frontend/src/pages/shoppable-carousel/__tests__/modules.test.ts` ——
    C 端 AI 带货图文目录（`src/pages/shoppable-carousel` / `src/components` /
    `src/hooks` / `src/lib` / `src/context`；左栏 `ShoppableCarouselConfig` 与底栏
    `ShoppableCarouselFooter`（张数步进 `ShoppableCarouselStepper`），右栏
    `ShoppableCarouselShowcase`（`OutputTabsPane` 页签外壳 + 模板网格
    `TemplateGrid` + 创作结果批次列表 `ShoppableCarouselResultList`）；
    模板取数落 `hooks.ts` 的 `useShoppableCarouselTemplates`，提交 / 删除 / 文案生成
    等写操作仍留在 `page.tsx`）；
  - `frontend/src/pages/template/__tests__/modules.test.ts` ——
    C 端婚纱写真模板目录（`src/pages/template` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`；左栏 `TemplateInputPane`（已选模板回显
    `TemplateSelectedCard`），右栏 `TemplateShowcase`（一级分类
    `TemplateCategoryNav` / 二级分组 `TemplateGroupNav` / 网格 `TemplateGallery` /
    历史 `TemplateHistory`）；模板取数落 `hooks.ts` 的 `useTemplateCatalog`，
    展平与筛选落 `utils.ts`，提交 / 删除等写操作仍留在 `page.tsx`）；
  - `frontend/src/pages/library/__tests__/modules.test.ts` ——
    C 端素材库目录（`src/pages/library` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`，日期分组、下载扩展名与空态文案落 `utils.ts`；
    页面按板块拆成 `LibraryToolbar` / `LibraryGroupPanel`（由
    `LibraryGroupByToggle` + `LibraryGroupFilter` + `LibraryGroupOptionLabel`
    组合）/ `LibraryBatchBar` / `LibraryLoadingState` / `LibraryErrorState` /
    `LibraryEmptyState` / `LibraryGrid`（`LibraryLoadMore`）；上传入口复用共享
    `ImageUploadInput` + `useImageUploadArea`，卡片与弹窗为 `LibraryAssetCard`
    （操作区 `LibraryAssetActions`、右键菜单
    `LibraryAssetMenu`）/ `LibraryMoveAssetsDialog` / `LibraryProjectManagerDialog`；
    取数落 `useAssets.ts`、项目列表落 `useProjects.ts`、分组状态与
    可见集合落 `useGroups.ts`、滚动哨兵落 `useInfiniteScroll.ts`、卡片
    懒加载落 `useNearViewport.ts`，大图查看器下标复用 `src/hooks/useLightboxIndex`，
    上传 / 删除 / 下载 / 移动等写操作仍留在 `page.tsx`）；
  - `frontend/src/pages/works/__tests__/modules.test.ts` ——
    C 端我的作品目录（`src/pages/works` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`，切日 / 模态判定 / 下载扩展名 / 脚注时间格式化落
    `utils.ts`，作品卡图片落 `Image.tsx`；页面按板块拆成 `WorksHeader` /
    `WorksToolbar`（由 `WorksFilterMenu` + `WorksCapabilityFilter` /
    `WorksDateFilter` / `WorksStatusFilter` / `WorksTaskFilter` 组合）/
    `WorksSelectionBar` / `WorksCountBar` / `WorksGrid`（`WorkCard`，浮层
    `WorkCardActionBar` / 原子 `WorkCardAction`、占位卡 `WorkCardPlaceholder`）/
    `WorksLoadMore` / `WorksGuestState` / `WorksEmptyState`；取数分页落
    `useTasks.ts`，筛选状态与可见列表落 `useFilters.ts`，大图查看器
    下标复用 `src/hooks/useLightboxIndex`）；
  - `frontend/src/pages/invitations/__tests__/modules.test.ts` ——
    C 端邀请页目录（`src/pages/invitations` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`，邀请海报绘制与二维码配色落 `utils.ts`；页面按板块拆成
    `InviteHero` / `InviteCheckinBlock` / `InviteMetricsBlock` / `InviteStepsBlock` /
    `InviteRelationsBlock` / `InviteRulesBlock` / `InvitePosterModal`，访客与失败态为
    `InviteGuestState` / `InviteErrorState`；主标题与步骤文案由 `utils.ts` 的
    `inviteHeroTitle` / `buildInviteSteps` 按真实规则派生，取数、绑定、签到与海报
    等写操作仍留在 `page.tsx`）；
  - `frontend/src/pages/account/__tests__/modules.test.ts` ——
    C 端账户中心目录（`src/pages/account` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`，多接口并行取数与金额 / 日期格式化；页面按板块拆成
    `AccountIdentityCard` / `AccountAssetsCard` / `AccountStatsCard` /
    `AccountOrdersCard` / `AccountMessagesCard` / `AccountSecurityCard` 六个展示卡
    与 `AccountPasswordModal` / `AccountDeleteModal` 两个弹窗，状态仍留在 `page.tsx`）；
  - `frontend/src/pages/stats/__tests__/modules.test.ts` ——
    C 端数据中心目录（`src/pages/stats` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`；KPI `StatsKpiGrid`、趋势 `StatsTrendPanel`、
    最近创作 `StatsRecentPanel`、常用能力 `StatsCapabilityPanel` 与空态
    `StatsEmptyPanel`；取数与自动刷新落 `hooks.ts` 的 `useStatsOverview`，
    日期 / 汇总 / 柱高换算落 `utils.ts`）；
  - `frontend/src/pages/credits/__tests__/modules.test.ts` ——
    C 端积分明细目录（`src/pages/credits` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`；余额 `CreditsHero`、汇总 `CreditsStatsGrid`、
    两个页签 `CreditsLedgerPanel` / `CreditsLotPanel`（窄屏 `CreditsLedgerList` /
    `CreditsLotList`）；账本取数与筛选分页落 `hooks.ts` 的 `useCreditsData`，
    筛选参数与备注口径落 `utils.ts`）；
  - `frontend/src/pages/packages/__tests__/modules.test.ts` ——
    C 端积分商城目录（`src/pages/packages` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`；页头 `PackagesHero`、会员 `PackagesPlanSection`、
    积分包 `PackagesProductSection`；价目与会员状态取数落 `hooks.ts` 的
    `usePackagesCatalog`，折合单价 / 最划算判定 / 按钮文案落 `utils.ts`）；
  - `frontend/src/pages/mobile-upload/__tests__/modules.test.ts` ——
    C 端手机上传落地页目录（`src/pages/mobile-upload` / `src/components` /
    `src/hooks` / `src/lib` / `src/context`；选图态 `MobileUploadEditor` 与单张
    `MobileUploadPreview`；压缩与 objectURL 生命周期落 `utils.ts` /
    `hooks.ts` 的 `useMobileUpload`，成功 / 失败 / 参数缺失三个终态留在
    `page.tsx`）；
  - `frontend/src/pages/tool/__tests__/modules.test.ts` ——
    通用工具页目录（`src/pages/tool` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`；页头 `ToolPageHeader`、上传与参数
    `ToolUploadCard`（单项 `ToolParamField`）、结果 `ToolResultCard`；上传 /
    建任务 / 轮询状态落 `hooks.ts` 的 `useToolPageTask`，能力路由兜底与
    运行时拦截仍留在 `page.tsx`）；
  - `frontend/src/pages/sitemap/__tests__/modules.test.ts` ——
    网站地图目录（`src/pages/sitemap` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`；顶部条 `SitemapTopbar`、页头 `SitemapHero`、
    分组卡 `SitemapSectionCard`、页脚 `SitemapFooter`；静态路由清单落
    `constants.ts`，能力可见性过滤落 `utils.ts`）；
  - `frontend/src/pages/qr-login/__tests__/modules.test.ts` ——
    扫码登录确认目录（`src/pages/qr-login` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`；页壳 `QrConfirmCard`，无效 / 待登录 / 待确认 /
    已处理四态分别为 `QrInvalidState` / `QrLoginRequiredState` /
    `QrConfirmState` / `QrResultState`；scan / confirm 与忙碌态落 `hooks.ts`
    的 `useQrLogin`）；
  - `frontend/src/pages/checkout/__tests__/modules.test.ts` ——
    C 端结算页目录（`src/pages/checkout` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`，幂等下单、支付轮询与券码试算下沉到 `utils.ts`；
    页面按板块拆成 `CheckoutOrderCard` / `CheckoutPaymentMethodCard` /
    `CheckoutAmountCard` / `CheckoutResultCard`，支付状态仍留在 `page.tsx`）；
  - `frontend/src/pages/orders/__tests__/modules.test.ts` ——
    C 端我的订单目录（`src/pages/orders` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`，筛选档位与可支付判定落 `utils.ts`；
    页面按板块拆成 `OrderCard` / `OrdersFilterBar` / `OrderInvoiceStatus` /
    `OrderInvoiceForm`，列表状态、轮询与写操作仍留在 `page.tsx`）；
  - `frontend/src/pages/tickets/__tests__/modules.test.ts` ——
    C 端我的工单目录（`src/pages/tickets` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`，类型 / 状态 / 优先级文案落 `constants.ts`；
    页面按板块拆成 `TicketFilters` / `TicketCard` / `TicketComposeForm` /
    `TicketThread`，列表分页、URL 同步与写操作仍留在 `page.tsx`）；
  - `frontend/src/pages/workbench/__tests__/modules.test.ts` ——
    C 端工作台目录（`src/pages/workbench` / `src/components` / `src/hooks` /
    `src/lib` / `src/context`，示例图映射与看板指标表落 `constants.ts`；
    页面按板块拆成 `WorkbenchToolGrid` / `WorkbenchAccountPanel` /
    `WorkbenchRecentPanel` / `WorkbenchDashboard`，统计取数与登录态仍留在 `page.tsx`）。
- 分层改动后跑：

  ```bash
  cd frontend && npx vitest run src/pages/admin/__tests__/modules.test.ts src/pages/product-detail src/pages/product-kit src/pages/viral-clone src/pages/creative-image src/pages/product-sku src/pages/local-redraw src/pages/background-remove src/pages/watermark-remove src/pages/product-retouch src/pages/image-translate src/pages/image-expand src/pages/product-recolor src/pages/rotate-angle src/pages/multi-image-fusion src/pages/landing src/pages/shoppable-carousel src/pages/template src/pages/library src/pages/works src/pages/invitations src/pages/account src/pages/stats src/pages/credits src/pages/packages src/pages/mobile-upload src/pages/tool src/pages/sitemap src/pages/qr-login src/pages/checkout src/pages/orders src/pages/tickets src/pages/workbench src/pages/admin/payments
  ```

- 类型校验以 `npm run typecheck` 为准。

## 6. 变更边界

- 拆分以「移动 + 改导入」为主，不改变行为；金额仍只在微积分边界换算。
- 重命名导出时同步改所有调用点与测试，不留兼容别名。
- 入口文件的注释与本文档是同一份约定；改规则时两处同批更新。
