# AI Fantas `/design` 页面采集与分析报告

采集日期：2026-12-15
目标地址：https://aifantas.com/design

## 1. 本地采集内容

- `html/design.html`：目标页面 HTML
- `static/`：Next.js 页面入口、运行时 chunk、设计页 chunk 与 CSS
- `assets/`：页面首屏模板图、营销背景图、favicon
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
- 底部营销倒计时条：48px
- 页面主体固定视口高度，内部面板独立滚动

主要区域：

1. 顶部项目名、保存提示、撤销/重做、画布尺寸、主题、AI 图文分层、导出。
2. 左侧工具：添加、模板、素材、文字、图片、背景、AI妙笔、我的。
3. 模板资源栏：搜索、同套模板、推荐/分类、比例筛选、双列模板网格。
4. 中央画布：画板、背景图、文字层、辅助线、图层选择态、缩放栏。
5. 右侧检查器：尺寸、位置、不透明度、背景图操作、图层列表。

## 3. 可见功能与交互

- 搜索模板 / 场景 / 尺寸
- 按 `全部尺寸`、`9:16`、`3:4`、`1:1`、`900×383`、`16:9` 筛选模板
- 点击模板替换画布内容
- 左侧资源抽屉展开 / 折叠
- 画布文字层点击选中
- 右侧图层列表切换当前图层
- 不透明度滑块
- 缩小、放大、显示当前缩放比例
- 浅色 / 深色主题切换
- 导出下载入口
- AI 图文分层、AI 抠图、AI 改图、调色、裁剪等入口
- 图层面板、画板网格总览、智能居中辅助线入口

目标站点还包含更深的真实编辑器能力：拖动、缩放、旋转、遮罩、异步 AI 任务轮询、多画板、PSD / ZIP 导出等。本次本地复刻先实现首屏工作台与关键可见交互，未连接目标站点的账号、付费和模型接口。

## 4. 开源库证据

从下载的运行时代码和 chunk 中确认或明确命中的库：

- React / ReactDOM：`static/framework-2687972b7e27c108.js`、`static/main-22763940e18e2c69.js`
- Next.js / Webpack：`static/design-c341e7ad04a41a36.js`、`static/webpack-0711213e30b2d019.js`
- Lucide 图标：`static/79308-e9fb6329d5208268.js`、`static/95221-d4bff43f88333c1e.js`
- Fabric.js：`static/64235.8d61b0bb7a43ef84.js`，与画布能力有关
- Three.js：`static/31623-eab1ee2707771710.js`、`static/67560-9f3bab463ffdcaa1.js`、`static/92864-606b6a6532f7f4a2.js`，属于站点其他 3D / 视频模块，不视为本页必需依赖
- Ant Design / `@ant-design`：共享 vendor chunk 中有命中，不能据此断言设计页整体由 Ant Design 组件构成
- Immer：共享状态与项目模块中命中
- SWR、clsx、jQuery、antd 等名称在静态 chunk 中命中；其中部分属于站点共享模块，未逐一归因到设计页主画布

本仓库已有并可复用：React、Vite、lucide-react、zustand、dnd-kit。为避免重复依赖，本次没有新增 Fabric.js 或 Three.js。

## 5. 本地复刻映射

- 页面入口：[frontend/src/pages/design/index.ts](../../../frontend/src/pages/design/index.ts)
- 页面实现：[frontend/src/pages/design/page.tsx](../../../frontend/src/pages/design/page.tsx)
- 页面样式：[frontend/src/pages/design/style.css](../../../frontend/src/pages/design/style.css)
- 模板数据：[frontend/src/pages/design/constants.ts](../../../frontend/src/pages/design/constants.ts)
- 路由：[frontend/src/App.tsx](../../../frontend/src/App.tsx)
- 本地模板图：`frontend/public/design-posters/`

本地复刻采用独立 `/design` 裸工作台路由，复用仓库已有 React / Vite / lucide-react，不调用目标站点的运行时接口，不改变原有 C 端工具路由。

## 6. 验证记录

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
