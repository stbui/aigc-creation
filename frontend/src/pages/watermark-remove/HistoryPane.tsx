import { memo, useMemo } from 'react';
import { ToolHistoryPane, ToolTrailingContext, type ToolTrailingControl } from './components';

interface HistoryPaneProps {
  refreshKey?: string;
  reuseTask: ToolTrailingControl['reuseTask'];
}

export const HistoryPane = memo(function HistoryPane({ refreshKey, reuseTask }: HistoryPaneProps) {
  const control = useMemo(() => ({ collapsed: false, toggle: () => undefined, reuseTask }), [reuseTask]);

  return (
    <ToolTrailingContext.Provider value={control}>
      <div
        className="min-h-0 self-stretch max-[1200px]:[&>[data-slot=tool-history-pane]]:hidden"
        data-testid="watermark-history-pane"
      >
        <ToolHistoryPane
          capability="remove_watermark"
          refreshKey={refreshKey}
          emptyText="暂无去水印记录"
          collapsible={false}
        />
      </div>
    </ToolTrailingContext.Provider>
  );
});
