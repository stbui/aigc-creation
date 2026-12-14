import { memo } from 'react';

import type { ToolHistoryTask } from './hooks';
import { HP_HISTORY_PANE, ToolHistoryGrid } from './components';

interface LocalRedrawHistoryContentProps {
  tasks: ToolHistoryTask[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

/** 创作结果 tab 的历史记录内容。 */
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
