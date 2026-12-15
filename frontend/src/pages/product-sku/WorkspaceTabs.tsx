import type { ReactNode } from 'react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from './components';

export type SkuWorkspaceTab = 'example' | 'canvas' | 'history';

interface ProductSkuWorkspaceTabsProps {
  example: ReactNode;
  canvas: ReactNode;
  history: ReactNode;
  /** 「创作结果」页签上的批次数量角标；0 不渲染。 */
  historyCount: number;
  tab: SkuWorkspaceTab;
  onTabChange: (tab: SkuWorkspaceTab) => void;
}

const TAB_TRIGGER = [
  'group/tab h-[30px] flex-none cursor-pointer gap-1.5 rounded-full border-0 px-4 py-0',
  'text-[13px] font-semibold text-muted-foreground hover:text-brand',
  'focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-brand focus-visible:ring-0',
  'data-[state=active]:bg-card! data-[state=active]:text-foreground',
  'data-[state=active]:shadow-[var(--shadow-1)]!',
  'after:hidden',
].join(' ');

/**
 * 商品 SKU 图右侧工作区：画布与历史结果在同一位置切换。
 *
 * 与局部重绘 / 产品精修同构 —— 桌面与窄屏都不再有独立的第三栏，
 * 也不再需要收起态与浮动抽屉入口。页签受控：点开历史结果要在同一位置
 * 切回画布，控制权留在 `ProductSkuWorkspace`。
 */
export function ProductSkuWorkspaceTabs({
  example,
  canvas,
  history,
  historyCount,
  tab,
  onTabChange,
}: ProductSkuWorkspaceTabsProps) {
  return (
    <section
      className="flex h-full min-h-0 min-w-0 flex-col gap-3 max-[900px]:h-auto"
      data-testid="sku-workspace-tabs"
    >
      <Tabs
        value={tab}
        onValueChange={(next) => onTabChange(next as SkuWorkspaceTab)}
        className="flex min-h-0 flex-1 flex-col gap-3"
      >
        <TabsList
          variant="line"
          aria-label="商品SKU图工作区"
          className="h-auto! gap-1 self-start rounded-full! border border-[var(--border-soft)] bg-muted p-1"
        >
          <TabsTrigger value="example" className={TAB_TRIGGER}>
            功能示例
          </TabsTrigger>
          <TabsTrigger value="canvas" className={TAB_TRIGGER}>
            创作画布
          </TabsTrigger>
          <TabsTrigger value="history" className={TAB_TRIGGER}>
            创作结果
            {historyCount > 0 && (
              <span className="rounded-full bg-brand-bg px-1.5 text-xs leading-4 font-bold text-brand group-data-[state=active]/tab:bg-brand group-data-[state=active]/tab:text-card">
                {historyCount}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="example" className="min-h-0 data-[state=active]:flex">
          <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-auto rounded-[var(--radius-panel)] bg-[var(--page-bg)] max-[900px]:h-auto">
            {example}
          </div>
        </TabsContent>

        <TabsContent value="canvas" className="min-h-0 data-[state=active]:flex">
          <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col max-[900px]:h-auto">
            {canvas}
          </div>
        </TabsContent>

        <TabsContent value="history" className="min-h-0 data-[state=active]:flex">
          <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col max-[900px]:h-auto">
            {history}
          </div>
        </TabsContent>
      </Tabs>
    </section>
  );
}
