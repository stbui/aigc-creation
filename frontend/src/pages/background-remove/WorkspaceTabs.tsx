import { useState, type ReactNode } from 'react';

import type { BackgroundRemoveController } from './hooks';
import {
  HP_HISTORY_PANE,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ToolHistoryGrid,
} from './components';

type WorkspaceTab = 'canvas' | 'history';

interface BackgroundRemoveWorkspaceTabsProps {
  canvas: ReactNode;
  history: BackgroundRemoveController['history'];
}

const TAB_TRIGGER = [
  'group/tab h-[30px] flex-none cursor-pointer gap-1.5 rounded-full border-0 px-4 py-0',
  'text-[13px] font-semibold text-muted-foreground hover:text-brand',
  'focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-brand focus-visible:ring-0',
  'data-[state=active]:bg-card! data-[state=active]:text-foreground',
  'data-[state=active]:shadow-[var(--shadow-1)]!',
  'after:hidden',
].join(' ');

/** 一键抠图右侧工作区：抠图编辑画布与历史创作结果共用同一位置。 */
export function BackgroundRemoveWorkspaceTabs({
  canvas,
  history,
}: BackgroundRemoveWorkspaceTabsProps) {
  const [tab, setTab] = useState<WorkspaceTab>('canvas');

  return (
    <section
      className="flex h-full min-h-0 min-w-0 flex-col gap-3 max-[900px]:h-auto"
      data-testid="background-remove-workspace-tabs"
    >
      <Tabs
        value={tab}
        onValueChange={(next) => setTab(next as WorkspaceTab)}
        className="flex min-h-0 flex-1 flex-col gap-3"
      >
        <TabsList
          variant="line"
          aria-label="一键抠图工作区"
          className="h-auto! gap-1 self-start rounded-full! border border-[var(--border-soft)] bg-muted p-1"
        >
          <TabsTrigger value="canvas" className={TAB_TRIGGER}>
            创作画布
          </TabsTrigger>
          <TabsTrigger value="history" className={TAB_TRIGGER}>
            创作结果
            {history.tasks.length > 0 && (
              <span className="rounded-full bg-brand-bg px-1.5 text-xs leading-4 font-bold text-brand group-data-[state=active]/tab:bg-brand group-data-[state=active]/tab:text-card">
                {history.tasks.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="canvas" className="min-h-0 data-[state=active]:flex">
          <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col max-[900px]:h-auto">
            {canvas}
          </div>
        </TabsContent>

        <TabsContent value="history" className="min-h-0 data-[state=active]:flex">
          <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col max-[900px]:h-auto">
            <section
              className={HP_HISTORY_PANE}
              aria-label="一键抠图创作结果"
              data-testid="background-remove-history-content"
            >
              <ToolHistoryGrid
                tasks={history.tasks}
                loading={history.loading}
                error={history.error}
                emptyText="暂无一键抠图记录"
                onRetry={history.retry}
              />
            </section>
          </div>
        </TabsContent>
      </Tabs>
    </section>
  );
}
