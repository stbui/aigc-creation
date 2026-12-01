# 字体 · 组件 · 细节规格

全站跨页共享的微规格：字体加载与字体栈、前台 UI 层主题（语义桥接已移除）、字号字重、圆角、阴影、过渡与边框。这是"每个页面都要遵守"的那一层，页面级规格文档只写与该页有关的偏离。

| 项 | 值 |
| --- | --- |
| 字体导入 | `frontend/index.html` |
| 设计令牌 | `frontend/src/styles/tokens.css` 的 `:root`（由 `global.css` 入口 @import）；分层与命名见 [`design-tokens.md`](design-tokens.md) |
| 前台 UI 层 | `frontend/src/ui/styles.css`（Tailwind 主题变量桥接到 `tokens.css` 令牌） |
| 后台外壳层 | `frontend/src/styles/admin.css`（后台中性令牌，作用于侧栏与顶栏） |
| 后台内容层 | 同一入口 `frontend/src/styles/admin.css`（`.admin-root` 统一声明，外壳与内容共享） |

## 1. 字体

### 1.1 加载

`frontend/index.html` 引入 Google Fonts，用**可变字体轴**覆盖 400–800 全档：

```
Inter          400..800
Noto Sans SC   400..800
display=swap
```

600 与 800 两个字重是必需的：全站大量使用 600 作强调、800 作数字与主按钮。缺失时浏览器会走合成伪粗体，字缘发糊，且字宽与真实字重不同，会连带影响布局。

**为什么是可变量而不是 5 个静态字重**：静态写法要 540 个 `@font-face` / 577 KB CSS（gzip 156 KB）；可变轴只要 108 个 face / 116 KB（gzip 31.5 KB），字形与 400–800 全部字重不变。800 仍可真实渲染，不会退化成合成伪粗体。中文按 `unicode-range` 分 101 个分片懒加载，只下当前页面用到的部分。

**必须非阻塞加载**：字体 CSS 用 `media="print"` + `onload="this.media='all'"` 引入，`<noscript>` 里保留普通 `<link>` 兜底。裸的 `<link rel="stylesheet">` 会阻塞首屏渲染；577 KB 的字体 CSS 在弱网下能拖住整页。`display=swap` 保证字体切换前文字已用系统字体可见。

`display=swap` 下 `document.fonts` 里显示 `unloaded` 是正常态（按需加载）。验证字重是否可用，看 face 是否**注册**，不看 `status`。

### 1.2 字体栈

```css
'Noto Sans SC', Inter, 'PingFang SC', 'Microsoft YaHei', Arial, sans-serif
```

Noto Sans SC 优先：Windows 没有 PingFang，把 webfont 放在首位才能跨平台一致。

**字体栈必须在 Tailwind 主题里再声明一次**（`ui/styles.css` 的 `--font-sans`），不能只靠 `base.css` 的 `body` 规则。`font-sans` 类与 shadcn 组件默认字体都取自这个变量，两处必须逐字一致。排查方法与证据见附录 A。

## 2. 字号与字重

全站主导字号 12 / 13 / 14，主导字重 600 / 700。**最小字号 12px**：任何页面、组件、图表刻度与内联样式都不得低于 12px（Tailwind `text-[10px]` / CSS `font-size: 10px` / `fontSize: 10` 一体禁止）。

| 场景 | 字号 / 字重 |
| --- | --- |
| 前台正文与表单 | 14px / 400 |
| 后台正文、字段与输入值 | 13px / 400；字段标签 500 |
| 卡片标题、菜单条目、导航项 | 13px / 600–700 |
| 辅助说明、meta | 12–12.5px / 400 |
| 页面标题 | 后台 22px / 600；C 端按页面规格 24–32px / 500–700 |
| 数字强调 | 600–800 |

基准字号维持 14px。改成 16px 会连锁改变 Button / Input / Select 等全部控件高度，收益与风险不成比例。

## 3. 前台 UI 层主题（语义桥接已移除）

> 2026-11-30 起，两端共用的 `styles/tailwind-theme.css` 中 `@theme inline` 语义桥接块已删除。
> shadcn 语义工具类（`bg-background` / `text-primary` / `border-border` / `rounded-*` / `bg-brand` 等）
> 不再由本仓注册，回退 Tailwind v4 默认行为。下面记录移除前的映射口径，供后续重建桥接或迁移类名时参照。

前台页面只从 `frontend/src/ui` 取件，底层与后台共用 shadcn/radix 原子件。移除前，颜色与圆角不另定义，靠 `@theme inline` 把 `tokens.css` 的令牌登记成工具类；原映射关系：

| Tailwind 语义变量 | 原来源令牌 |
| --- | --- |
| `--color-primary` / `--color-ring` | `--brand` |
| `--color-background` / `--color-card` | `--card-bg` |
| `--color-foreground` | `--text-strong` |
| `--color-muted-foreground` | `--text-muted` |
| `--color-border` / `--color-input` | `--border` |
| `--radius-sm … --radius-2xl` | `--radius-tag … --radius-hero` |

**令牌按视觉层取源**：前台与后台外壳的品牌色由 `tokens.css` 的 `:root` 驱动；后台业务内容的中性色与语义色由 `.admin-root` 作用域与 `radar-admin.css` 驱动。页面不写裸 hex，也不新增同义色簇。桥接移除后如出现语义类失效，应恢复 `@theme inline` 映射或把页面类名迁到已注册令牌，不要在组件里写死颜色。

## 4. 圆角

只用这五档 + 胶囊：

| token | 值 |
| --- | --- |
| `--radius-tag` | 4px |
| `--radius-control` | 8px |
| `--radius-card` | 12px |
| `--radius-panel` | 16px |
| `--radius-hero` | 24px |
| `--radius-pill` | 999px |

单个组件需要中间值时按面写字面值，但不得因此新增同义 token 簇。

## 5. 阴影与 focus ring

| 用途 | 值 |
| --- | --- |
| 抽屉 | `-8px 0 24px #1f232924` |
| 悬浮按钮 | `0 4px 12px #1f232933` |
| 弹层 | `0 14px 40px #22294314` |
| focus ring | `0 0 0 3px #5546d81a` |

shadcn 控件的 focus ring 取自 `--color-ring`（即 `--brand`），改令牌即自动变紫。自绘组件要手写 focus ring 时使用上表的紫色值，不要用浏览器默认蓝。后台不适用本条：`.admin-root` / `.admin-portal` 已把 `--brand` 重映射为近黑 `#111318`，后台焦点环与焦点轮廓都是中性色。

## 6. 过渡时长

| 场景 | 值 |
| --- | --- |
| 颜色 / 背景 | `.18s` |
| 位移 / 缩放 | `.18s` |
| 透明度 | `.2s` |

允许 `.15s` 与 `.2s` 的混用，差异在 30ms 级别，不构成可感知问题，不要为此做全站替换。

## 7. 边框

| 用途 | 变量 / 值 |
| --- | --- |
| 常规描边 | `--border` `#e5e7ef` |
| 外壳浅描边 | `--color-border-soft` `#f2f3f5`（顶栏下边框） |
| shadcn 默认边框 | `--color-border`（等于 `--border` `#e5e7ef`） |

新增描边前先确认这三档能不能覆盖；不要引入第四种近似的灰色。

## 8. 硬编码禁令

页面一律引用 `var(--token)`，不写裸 hex。`--color-primary` 历史上一度是蓝色 `#2563eb`，与紫系页面混用导致 hover 时蓝紫跳变 —— 这类同义色簇是最容易复发的样式缺陷。

新增颜色前先确认所在视觉层：前台与后台外壳查 `tokens.css`，后台业务内容查 `radar-admin.css`。确需新增时在对应层定义语义 token，并全量替换裸值。

## 附录 A · 字体生效的排查方法

判断"哪个字体声明真正生效"不能只读 CSS 文本，要读浏览器**实际绘字**的字体：

1. 用 CDP 的 `CSS.getPlatformFontsForNode` 取节点真实使用的 platform font（`isCustomFont: true` 表示是 webfont）。
2. 沿祖先链逐级取计算样式，找到字体栈的切换点。正常情况下到 `body` 为止都应是同一栈；中途变化说明该子树用了别的 `font-family`（自定义类或内联样式）。
3. 修复入口是 `base.css` 的 `body` 与 `ui/styles.css` 的 `--font-sans`，不要在页面里补字体声明。

## 附录 B · 视觉断言的复核纪律

1. **溢出扫描必须先等真实内容**。`networkidle` 不等于渲染完成；骨架屏阶段做 `scrollWidth` 扫描必然全绿但无意义。先 `waitForSelector` 目标元素、断言元素数 > 0，再扫。
2. **截图误读要用 DOM 复核**。肉眼看截图得到的结论（"多了一项导航"之类）必须回到 DOM 确认。
3. **计算样式扫描是查品牌色残留的唯一可靠手段**。`grep` 只能查到静态 CSS，查不到 Tailwind 生成的工具类与运行时组合。

## 附录 C · 换字族暴露的布局缺陷

字体一旦换成更宽的字族，会放大此前被窄字族掩盖的布局缺陷。两类典型：

| 现象 | 根因 | 修法 |
| --- | --- | --- |
| 卡片描述冲出卡片 | ① 覆盖层静态重述描述块样式，丢了 `white-space` / `overflow` / `text-overflow` 三件套；② 浏览器 UA 给 `<button>` 设了 `align-items: center`，column flex 子项因此不 stretch，按 min-content 定宽 | 删除覆盖层里与基座同值的重述；容器加 `align-items: stretch` + `min-width: 0` |
| 两列卡片 meta 折行把卡高撑高 | 两段 meta 各自换行 | 左段省略号截断，右段 `white-space: nowrap` |

这两类都不是字体问题本身，换回窄字族也照样溢出，只是不明显。

## 附录 D · 字体栈的声明与生效位置

字体栈有且只有两个声明点，两处必须一致：

| 位置 | 内容 | 覆盖范围 |
| --- | --- | --- |
| `base.css` 的 `body` | 同上字体栈 | body 自身与继承它的页面文本 |
| `ui/styles.css` 的 `--font-sans` | 同上字体栈 | `font-sans` 工具类与 shadcn 组件 |

只改其中一处会出现"部分区域字体不同"的诡异现象。改动字体栈时两处同改，并用附录 A 的方法复测实际渲染字体。
