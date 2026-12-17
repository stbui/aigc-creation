# AI Fantas `/design` 页面采集与分析报告

首次采集：2026-12-15；静态分析更新：2026-12-17

目标地址：https://aifantas.com/design

## 1. 本地采集内容

- `html/design.html`：目标页面 HTML
- `static/`：Next.js 页面入口、运行时 chunk、设计页 chunk 与 CSS
- `assets/`：104 款模板引用的 92 张不同底图、活动背景图、favicon
- `api/`：`site-config`、`card-shop-settings`、`manifest`、健康检查等接口响应样本
- `analysis/`：资源清单、CSS 变量、依赖线索与本报告

页面资源来自目标站点公开页面，仅用于本地视觉分析与复刻，不直接嵌入目标站点的业务脚本或 API。

## 2. 页面布局

浏览器实测视口：1612 × 1678 CSS px，DPR 2。

- 顶部工作栏：52px
- 左侧垂直工具轨：64px
- 左侧资源抽屉：280px，可折叠
- 中央画布：弹性宽度，背景为浅灰工作区
- 右侧属性检查器：约 280–296px
- 全站活动条：位于工作栏上方（并非底部），实测 48px。按 `28974.3f8e85e95c905475.js`，宽度不超过 900px 时最小高度改为 44px，不超过 600px 隐藏描述。工作室从视口高度减去实际占用高度
- 页面主体固定视口高度，内部面板独立滚动

主要区域：

1. 顶部项目名、保存提示、撤销/重做、画布尺寸、主题、AI 图文分层、导出。
2. 左侧工具：添加、模板、素材、文字、图片、背景、AI妙笔、我的。
3. 模板资源栏：搜索、同套模板、推荐/分类、比例筛选、双列模板网格。
4. 中央画布：画板、背景图、文字层、辅助线、图层选择态、缩放栏。
5. 右侧检查器：画板和选中层各有属性面板，提供尺寸、位置、不透明度、文字、背景图及 AI 工具。
6. 底部浮栏：图层列表、画板切换与总览、辅助线、无水印导出、缩放、操作演示、帮助。

## 3. 可见功能与交互

- 搜索模板 / 场景 / 尺寸
- 按 `全部尺寸`、`9:16`、`3:4`、`1:1`、`900×383`、`16:9` 筛选模板
- 点击模板替换画布内容
- 左侧资源抽屉展开 / 折叠
- 画布文字层点击选中
- 左下角图层弹层切换当前层、排序、锁定、显隐、复制与删除
- 不透明度滑块
- 缩小、放大、显示当前缩放比例
- 浅色 / 深色主题切换
- 导出下载入口
- AI 图文分层、AI 抠图、AI 改图、调色、裁剪等入口
- 图层面板、画板网格总览、智能居中辅助线入口

### 状态和流程差异排查依据

| 区域 | 参考脚本中的行为 | 本地边界 |
| --- | --- | --- |
| 图层与画板 | 画板可拖动图层、缩放、旋转、吸附、编辑文字、裁剪背景和画遮罩。方向键逐次记历史；底部增删、复制画板会清空选层，检查器复制与删除没有该操作 | 编辑历史最多 25 项。访客工程存于当前标签页，登录工程按真实用户 ID 隔离 |
| 导出 | 顶部 5 项：PNG、JPG、仅图层透明 PNG、ZIP、PSD；工程 JSON 和 SVG 在检查器内 | 本地 Canvas 导出前三种，SVG 在浏览器矢量化。PSD、ZIP 只下载真实分层返回的文件 |
| 演示 | `33134` 加载 `64235` 目录，当前页优先；`3984` 处理预览。入口由全站外壳注入，不在工具轨 | 本地目录 178 条，其中设计页 8 条的 MP4 和 WebP 已本地化。其余 170 条引用原站公开媒体，不代表已离线可用 |
| AI | 原图优先取选中图片，否则生成长边至多 1600px 的画板快照；分层导出另取全尺寸快照 | 复用本站模型链路。妙笔用 `free_create`，改图、消除、尺寸重排、扩图与原位改字用 `local_redraw`，清晰化用 `enhance`。抠图用 `matting`，白底为透明主体合成，不等同于原站生成带落地阴影的白底。价格、线路及成图未经等价验证 |
| 结构化数据 | OCR、翻译返回文字条目；分层返回图层和文件 URL。仅分层结果按画板对象引用复用 | 本站尚无这两类结构化服务。保留请求、响应和写回分支；未接入时不给出虚构结果，不上传或建单 |
| 活动条 | `6534` 决定是否展示并测量高度；`_app` 的 87113 模块按 `endAt + (floor((now - endAt) / 一天) + 1) × 一天` 计算自动续期时间。采集时为 `modal_bar`，访客可见通栏，不自动弹出会员活动 | 只展示本站 `/marketing/popup` 返回的有效活动，按 `serverNow` 和 `endAt` 计时。无活动不占位，不使用原站快照续期或上报 |
| 定价 | `58527` 提供全屏弹层、滚动区、关闭和焦点管理。升级或充值不直接导航离开编辑器 | 弹层内复用本站商城，价格、资格、登录和结算由本站提供；不是原站定价内容的复刻 |

## 4. 开源库证据

从下载的运行时代码和 chunk 中确认或明确命中的库：

- React / ReactDOM：`static/framework-2687972b7e27c108.js`、`static/main-22763940e18e2c69.js`
- Next.js / Webpack：`static/design-c341e7ad04a41a36.js`、`static/webpack-0711213e30b2d019.js`
- Lucide 图标：`static/79308-e9fb6329d5208268.js`、`static/95221-d4bff43f88333c1e.js`
- 画布：`static/70699.43f1728e6db67b88.js` 使用 DOM 图层、Pointer Events、Canvas 2D。此前命中 `fabric` 的 `static/64235.8d61b0bb7a43ef84.js` 记录的是 `ecommerce-fabric` 面料教程，不能据此认定页面使用 Fabric.js
- Three.js：`static/31623-eab1ee2707771710.js`、`static/67560-9f3bab463ffdcaa1.js`、`static/92864-606b6a6532f7f4a2.js`，属于站点其他 3D / 视频模块，不视为本页必需依赖
- Ant Design / `@ant-design`：共享 vendor chunk 中有命中，不能据此断言设计页整体由 Ant Design 组件构成
- Immer：共享状态与项目模块中命中
- SWR、clsx、jQuery、antd 等名称在静态 chunk 中命中；其中部分属于站点共享模块，未逐一归因到设计页主画布

本仓库已有并可复用：React、Vite、lucide-react、zustand、dnd-kit。为避免重复依赖，本次没有新增 Fabric.js 或 Three.js。

## 5. 本地复刻映射

- 页面入口：[frontend/src/pages/design/index.ts](../../../frontend/src/pages/design/index.ts)
- 页面实现：[frontend/src/pages/design/page.tsx](../../../frontend/src/pages/design/page.tsx)
- 页面样式：[frontend/src/pages/design/style.css](../../../frontend/src/pages/design/style.css)
- 模板数据：[data.ts](../../../frontend/src/pages/design/data.ts)，资源栏：[components.tsx](../../../frontend/src/pages/design/components.tsx)
- 编辑状态：[hooks.ts](../../../frontend/src/pages/design/hooks.ts)，画布：[Stage.tsx](../../../frontend/src/pages/design/Stage.tsx)，检查器：[Inspector.tsx](../../../frontend/src/pages/design/Inspector.tsx)
- 导出：[exporter.ts](../../../frontend/src/pages/design/exporter.ts)，任务：[useDesignAiTask.ts](../../../frontend/src/pages/design/useDesignAiTask.ts)
- 操作演示：[StudioDemos.tsx](../../../frontend/src/pages/design/StudioDemos.tsx)，目录：[demoCatalog.ts](../../../frontend/src/pages/design/demoCatalog.ts)，本地媒体：`frontend/public/tutorials/site/`
- 活动通栏与定价弹层：[StudioCampaign.tsx](../../../frontend/src/pages/design/StudioCampaign.tsx)
- 路由：[frontend/src/App.tsx](../../../frontend/src/App.tsx)
- 本地模板图：`frontend/public/design-posters/`

本地复刻采用独立 `/design` 裸工作台路由，复用仓库已有 React / Vite / lucide-react，不调用目标站点的运行时接口，不改变原有 C 端工具路由。

## 6. 验证记录

**2026-12-17 静态对照**：将参考 `4aa9b52172cc5c8c.css` 的设计模块类名去除构建哈希后，和本地 `style.css` 首行相同（各 50,022 字符）。该结论不覆盖全局样式、独立弹层和活动条，也不证明像素或功能一致。另以 `python3 -I` 解析本地提取的目标模板 JSON 与 `data.ts`：104 个模板、611 个图层的 ID、顺序、图层数量和原始字段逐项无差异；`FONT_OPTIONS`、`SIZE_PRESETS`、`DEFAULT_ADJUSTMENTS`、`FILTER_PRESETS`、`TEXT_PRESETS`、`VECTOR_ASSETS`、`BACKGROUND_PRESETS` 七组常量均逐项一致。目标全局 reset 仅清除 button 外观，本地 Tailwind preflight 还会清除控件间距和媒体默认 display；已在 `style.css`、`demos.css`、`loading.css`、`campaign.css` 的设计页作用域恢复目标行为，已有模块显式样式保持优先。独立教程悬停预览也补齐了目标的 0.5px 几何更新门槛和 `ResizeObserver` 触发，未改变 500ms 显示、200ms 离开和 top/bottom/right/left 位置顺序。AI 请求继续严格走本地能力目录、模型选路、任务轮询和真实失败边界；目标站的 `/api/generate-image` 等请求不是本地合同，未接入或伪造。旧版记录不适用于最新修改；新版本尚未重新运行类型检查、构建或浏览器验证。

**此前 5100 端口的历史浏览器记录**：访问 `http://localhost:5100/design`，观察到 104 款模板、搜索“护肤”2 款、1:1 筛选 6 款、抽屉折叠、图层选择、主题、缩放、裁剪、遮罩、五项导出菜单、SVG 矢量化与 JSON 下载。未据此判定新演示、活动条、定价和模型链路通过。

**2026-12-15 首次采集时的记录（旧版）**：

- `npm --prefix frontend run typecheck`：shadcn 检查和文件体积守卫通过；被已有错误阻断：
  - `frontend/src/pages/admin/storage/utils.ts:61`
  - `frontend/src/pages/outfit-flat-lay/page.tsx:270`
- `npm --prefix frontend run build:prod`：同上，未进入 Vite 打包阶段
- 本地前端开发服务器：5100 被既有残留占用且无可连接服务，未停止不明进程；改用 5101 验证
- 浏览器访问 `http://127.0.0.1:5101/design`：页面成功渲染
- 浏览器验证：
  - 1:1 比例筛选后显示对应模板
  - 搜索“护肤”后模板列表缩减为 2 项
  - 左侧抽屉成功折叠
  - 图层列表成功切换到 `YOUR LOGO`
  - 缩放从 68% 变为 78%
  - 深色主题成功生效
  - 导出按钮存在
  - 最终控制台错误数为 0
