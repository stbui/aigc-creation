import { Panel, StaleError } from './components';
import { PluginTable } from './PluginTable';
import type { PluginView } from './types';

interface ListViewProps {
  items: PluginView[];
  loading: boolean;
  error: string | null;
  writable: boolean;
  /** 正在处理的插件 id（或安装 / 目录拉取的常量键）；行内按钮据此禁用 */
  busy: string | null;
  onDetail: (row: PluginView) => void;
  onVerify: (row: PluginView) => void;
  onToggle: (row: PluginView) => void;
  onUninstall: (row: PluginView) => void;
  onRetry: () => void;
}

/**
 * 插件清单（scheme 视图 `ListView`）。
 *
 * 只负责表格与面板外壳，取数在 `useList`、写操作在 `usePluginActions`。
 *
 * 首次加载不在面板这一层画骨架 —— 表格自带 `TableSkeleton`，它按 `columns`
 * 的 width / align 排真实列宽，切换时不会横向重排；面板级的等宽灰条既没有
 * 列宽也没有行高，反而多一套形态。刷新失败但手上还有上一次的数据：只挂提示，
 * 不把整个列表藏起来。
 */
export function ListView({
  items,
  loading,
  error,
  writable,
  busy,
  onDetail,
  onVerify,
  onToggle,
  onUninstall,
  onRetry,
}: ListViewProps) {
  return (
    <Panel
      title="插件清单"
      note="停用只影响新建调用的协议解析：引用该协议的渠道模型会在调用时失败并退款。"
    >
      {error && items.length > 0 && <StaleError error={error} onRetry={onRetry} />}
      <PluginTable
        items={items}
        loading={loading}
        error={error}
        writable={writable}
        busy={busy}
        onDetail={onDetail}
        onVerify={onVerify}
        onToggle={onToggle}
        onUninstall={onUninstall}
        onRetry={onRetry}
      />
    </Panel>
  );
}