import { Download } from 'lucide-react';

import type { WorksFilters } from './useFilters';
import { WorksCapabilityFilter } from './CapabilityFilter';
import { WorksDateFilter } from './DateFilter';
import { WorksStatusFilter } from './StatusFilter';
import { WorksTaskFilter } from './TaskFilter';
import { WS_DOWNLOAD, WS_FILTER_CLEAR, WS_TOOLBAR } from './classes';
import { WORKS_TOOLBAR_TEST_ID } from './constants';

/**
 * 我的作品 · 工具栏。
 *
 * 只做组合：四个筛选浮层（业务类型 / 日期 / 状态 / 所属任务）+「清除筛选」+
 * 「下载所选」。筛选状态由 `useWorksFilters` 持有，每个筛选器只接收自己那一
 * 片状态与语义化动作，不再把 20 多个字段摊进一个组件。
 *
 */
export interface WorksToolbarProps {
  /** 筛选状态全集（`useWorksFilters` 的返回值） */
  filters: WorksFilters;
  /** 已勾选作品数（下载按钮上的计数） */
  selectedCount: number;
  /** 已勾选且已出图的数量：为 0 时下载按钮禁用 */
  downloadableCount: number;
  onDownloadSelected: () => void;
}

export function WorksToolbar({
  filters,
  selectedCount,
  downloadableCount,
  onDownloadSelected,
}: WorksToolbarProps) {
  const {
    selectedCapabilities,
    setSelectedCapabilities,
    capabilityGroups,
    datePreset,
    setDatePreset,
    customRange,
    setCustomRange,
    selectedStatuses,
    taskQuery,
    setTaskQuery,
    selectedTaskIds,
    setSelectedTaskIds,
    matchedTasks,
    activeFilterCount,
    clearAll,
    toggleCapability,
    toggleStatus,
    toggleTask,
  } = filters;

  return (
    <div className={WS_TOOLBAR} data-testid={WORKS_TOOLBAR_TEST_ID}>
      <WorksCapabilityFilter
        selected={selectedCapabilities}
        groups={capabilityGroups}
        onClear={() => setSelectedCapabilities([])}
        onToggle={toggleCapability}
      />

      <WorksDateFilter
        preset={datePreset}
        range={customRange}
        onPresetChange={setDatePreset}
        onRangeChange={setCustomRange}
      />

      <WorksStatusFilter selected={selectedStatuses} onToggle={toggleStatus} />

      <WorksTaskFilter
        query={taskQuery}
        selected={selectedTaskIds}
        matched={matchedTasks}
        onQueryChange={setTaskQuery}
        onClear={() => setSelectedTaskIds([])}
        onToggle={toggleTask}
      />

      {/* 清除筛选紧跟筛选器 (次要动作), 主操作「下载所选」守在工具栏右端 */}
      {activeFilterCount > 0 && (
        <button type="button" className={WS_FILTER_CLEAR} onClick={clearAll}>
          清除筛选
        </button>
      )}

      <button
        type="button"
        className={WS_DOWNLOAD}
        disabled={downloadableCount === 0}
        title={downloadableCount === 0 ? '请先勾选已生成成功的作品' : undefined}
        data-testid="works-download"
        onClick={onDownloadSelected}
      >
        <Download size={14} />
        下载所选{selectedCount > 0 ? ` (${selectedCount})` : ''}
      </button>
    </div>
  );
}
