import { memo } from 'react';
import { ChevronRight, ChevronUp, History } from 'lucide-react';

import type { ToolHistoryTask } from './hooks';
import {
  HP_FLOAT_TOGGLE_ALWAYS,
  HP_FLOAT_TOGGLE_EXPANDED_HIDDEN,
  HP_HEAD_COLLAPSED,
  HP_HISTORY_COLLAPSE,
  HP_HISTORY_HEAD,
  HP_HISTORY_HEAD_H2,
  HP_HISTORY_PANE,
  HP_HISTORY_SCROLL,
  HP_PANE_COLLAPSED,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  ToolHistoryGrid,
  cn,
} from './components';

interface LocalRedrawHistoryPaneProps {
  tasks: ToolHistoryTask[];
  loading: boolean;
  error: string | null;
  /** 桌面右栏是否收起 */
  collapsed: boolean;
  /** 窄屏抽屉开关；选中历史产出后由页面关闭 */
  drawerOpen: boolean;
  onToggle: () => void;
  /** 浮动按钮：窄屏开抽屉，桌面展开右栏（视口判定在 hook） */
  onToggleFromFloat: () => void;
  onCloseDrawer: () => void;
  onRetry: () => void;
}

/**
 * 局部重绘历史栏：桌面右栏 + 收起后的浮动按钮 + 窄屏抽屉。
 *
 * 用 `memo` 隔离：页面每输入一个描述字符都会重渲染，而历史数据与折叠态
 * 都没变时应跳过这棵子树（最多 24 张历史卡）。
 */
export const LocalRedrawHistoryPane = memo(function LocalRedrawHistoryPane({
  tasks,
  loading,
  error,
  collapsed,
  drawerOpen,
  onToggle,
  onToggleFromFloat,
  onCloseDrawer,
  onRetry,
}: LocalRedrawHistoryPaneProps) {
  const toggleLabel = collapsed ? '展开历史记录' : '收起历史记录';

  return (
    <>
      <aside
        className={cn(
          HP_HISTORY_PANE,
          '[@media(max-width:1200px)]:hidden',
          collapsed && HP_PANE_COLLAPSED,
        )}
        aria-label="局部重绘历史记录"
        data-testid="redraw-history-pane"
      >
        <div className={`${HP_HISTORY_HEAD}${collapsed ? ` ${HP_HEAD_COLLAPSED}` : ''}`}>
          <h2 className={HP_HISTORY_HEAD_H2}>
            <History size={15} />
            历史记录
          </h2>
          <button
            type="button"
            className={HP_HISTORY_COLLAPSE}
            aria-label={toggleLabel}
            aria-expanded={!collapsed}
            title={toggleLabel}
            onClick={onToggle}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronUp size={16} />}
          </button>
        </div>
        {collapsed ? null : (
          <div className={HP_HISTORY_SCROLL}>
            <ToolHistoryGrid
              tasks={tasks}
              loading={loading}
              error={error}
              emptyText=""
              onRetry={onRetry}
            />
          </div>
        )}
      </aside>

      <button
        type="button"
        className={cn(HP_FLOAT_TOGGLE_ALWAYS, !collapsed && HP_FLOAT_TOGGLE_EXPANDED_HIDDEN)}
        data-testid="redraw-history-float-toggle"
        aria-label="历史记录"
        title="历史记录"
        onClick={onToggleFromFloat}
      >
        <History size={16} />
      </button>

      <Sheet open={drawerOpen} onOpenChange={(next) => !next && onCloseDrawer()}>
        <SheetContent side="right" style={{ width: 320 }}>
          <SheetHeader>
            <SheetTitle>历史记录</SheetTitle>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            <ToolHistoryGrid
              tasks={tasks}
              loading={loading}
              error={error}
              emptyText=""
              onRetry={onRetry}
            />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
});

interface LocalRedrawHistoryContentProps {
  tasks: ToolHistoryTask[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

/** 创作结果 tab 的历史记录内容，不包含旧的第三栏折叠与抽屉壳。 */
export const LocalRedrawHistoryContent = memo(function LocalRedrawHistoryContent({
  tasks,
  loading,
  error,
  onRetry,
}: LocalRedrawHistoryContentProps) {
  return (
    <section
      className={HP_HISTORY_PANE}
      aria-label="局部重绘历史记录"
      data-testid="redraw-history-content"
    >
      <ToolHistoryGrid
        tasks={tasks}
        loading={loading}
        error={error}
        emptyText="暂无局部重绘记录"
        onRetry={onRetry}
      />
    </section>
  );
});
