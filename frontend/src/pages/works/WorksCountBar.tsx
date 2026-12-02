import { WS_COUNT_EXTRA, WS_COUNT_ROW, WS_SORT_LABEL } from './worksClasses';

/**
 * 计数行：作品数在左，排序说明在右。
 *
 * 「张作品」只数有产出的卡片；生成中的任务仍以占位卡出现在网格里，但还不是
 * 作品。计数不能直接用列表长度，否则一个生成中任务就会让我的作品与素材库的
 * 生成图数量对不上。
 */
export interface WorksCountBarProps {
  worksCount: number;
  /** 列表里尚未出图的任务数 */
  pendingCount: number;
  /** 当前页签是否为视频作品 */
  video: boolean;
}

export function WorksCountBar({ worksCount, pendingCount, video }: WorksCountBarProps) {
  return (
    <div className={WS_COUNT_ROW} data-testid="works-count-row">
      <span>
        {worksCount} {video ? '个视频' : '张作品'}
        {pendingCount > 0 && (
          <em className={WS_COUNT_EXTRA}>
            {' · 另有 '}
            {pendingCount}
            {' 个生成中任务'}
          </em>
        )}
      </span>
      <span className={WS_SORT_LABEL}>按创作时间从新到旧</span>
    </div>
  );
}
