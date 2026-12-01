import type { CSSProperties, ReactNode } from 'react';

export interface SplitPanelProps {
  /** 左栏内容（输入表单） */
  pane: ReactNode;
  /** 右栏内容（功能示例 / 创作结果） */
  children: ReactNode;
  /** 页面可见标题, 渲染为屏读用的 sr-only h1 */
  title: string;
  /** 左栏定宽（px）, 默认 432 */
  paneWidth?: number;
  /** 弹窗等覆盖层, 渲染在骨架根末尾（Radix Portal 不进栅格轨道） */
  overlays?: ReactNode;
  /** 追加在骨架根上的类: 只放页面专属的内/外边距, 不覆盖骨架本身 */
  className?: string;
}

/**
 * 工具页左右分栏骨架（product-kit / product-detail 共用）: 左栏定宽 + 右栏弹性,
 * 固定视口高度。
 *
 * 骨架约定（与 `docs/design/standards/responsive-layout.md`、`AppLayout.css`
 * 的工作台契约一致）:
 * - 根节点带 `data-tool-workspace`, 外壳据此把 `.app-content` 收成单屏滚动;
 * - 负边距抵消 `.app-content` 的 24/24/32 内边距（须与其逐值相等, 见 AppLayout.css
 *   注释）, 再套线上实拍的 16 24 16 16; ≤900px 内边距档位变了, 归零负边距;
 * - 高度取「视口减顶栏」, 行轨锁在 `minmax(0,1fr)` 内, 让两栏各自内部滚动,
 *   不被左栏长表单撑出第二层页面滚动;
 * - ≤900px 转单列文档流, 高度交回内容。
 *
 * 栏宽走 CSS 变量而非拼接任意值类名, 否则 Tailwind JIT 扫不到运行时生成的类。
 */
export const SplitPanel = ({
  pane,
  children,
  title,
  paneWidth = 432,
  overlays,
  className = '',
}: SplitPanelProps) => (
  <div
    data-tool-workspace
    style={{ '--split-pane-width': `${paneWidth}px` } as CSSProperties}
    className={[
      // 逃逸 app-content 内边距, 还原线上实拍 16 24 16 16
      '-mx-[24px] -mt-[24px] -mb-[32px] py-[var(--space-16)] pr-[var(--space-24)] pl-[var(--space-16)]',
      'box-border grid min-h-[620px]',
      'h-[calc(100vh_-_var(--workspace-topbar-height))]',
      'grid-cols-[var(--split-pane-width)_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] items-start gap-[var(--space-16)]',
      'max-[900px]:mx-0 max-[900px]:mt-0 max-[900px]:mb-0 max-[900px]:h-auto max-[900px]:min-h-0 max-[900px]:grid-cols-1 max-[900px]:grid-rows-[auto]',
      className,
    ].join(' ')}
  >
    <h1 className="sr-only">{title}</h1>
    <div className="h-full min-h-0 min-w-0">{pane}</div>
    <div className="h-full min-h-0 min-w-0">{children}</div>
    {overlays}
  </div>
);
