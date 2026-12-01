import { RefreshCw } from 'lucide-react';

import type { WorksTab } from './useWorksFilters';
import {
  WS_HEAD,
  WS_HEADING,
  WS_HEADING_H1,
  WS_HEADING_SUB,
  WS_REFRESH,
  WS_REFRESH_SPINNER,
  WS_TAB,
  WS_TABS,
} from './worksClasses';

/** 页头：标题 / 说明 + 刷新；页签紧跟在页头下方 */
export interface WorksHeaderProps {
  loading: boolean;
  /** 访客不可刷新（作品接口需鉴权） */
  canRefresh: boolean;
  tab: WorksTab;
  onRefresh: () => void;
  onSwitchTab: (tab: WorksTab) => void;
}

const TABS: ReadonlyArray<{ value: WorksTab; label: string }> = [
  { value: 'image', label: '图片作品' },
  { value: 'video', label: '视频作品' },
];

export function WorksHeader({
  loading,
  canRefresh,
  tab,
  onRefresh,
  onSwitchTab,
}: WorksHeaderProps) {
  return (
    <>
      <header className={WS_HEAD} data-testid="works-head">
        <div className={WS_HEADING} data-testid="works-heading">
          <h1 className={WS_HEADING_H1}>我的作品</h1>
          <p className={WS_HEADING_SUB}>所有生成产出都汇总在这里，可查看大图、批量下载或再次创作。</p>
        </div>
        <button
          type="button"
          className={WS_REFRESH}
          disabled={loading || !canRefresh}
          onClick={onRefresh}
        >
          <RefreshCw size={14} className={loading ? WS_REFRESH_SPINNER : undefined} />
          刷新
        </button>
      </header>
      <div className={WS_TABS} role="tablist">
        {TABS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            className={WS_TAB}
            onClick={() => onSwitchTab(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </>
  );
}
