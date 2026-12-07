import { WS_COUNT_EXTRA, WS_COUNT_ROW, WS_SORT_LABEL } from './classes';

/**
 * 计数行：作品数在左，排序说明在右。
 *
 * ## 口径（Item 88 A）
 *
 * 首屏曾出现「50 张作品 / 加载更多（还有 43 个）」，而服务端返回 `total=67`：
 * 计数只数**已加载页**里带 `outputAsset` 的任务，用户会把 50 与 43 相加读成 93。
 *
 * 现在两个数字都来自服务端并各自标注：
 *   - 主计数按当前页签数已加载的作品（图片 / 视频互不混排，服务端 `total`
 *     不区分页签，直接拿它当「张作品」会在视频页签把图片也算进去）；
 *   - 未加载完时额外给出「已加载 X / 共 total 个」，`total` 与 `excludeFailed=1`
 *     同口径，用户一眼能看出还剩多少，不会再与「加载更多」打架。
 *   - 筛选生效时 `total` 不是当前视图的数量，此时只报已加载的真实计数。
 */
export interface WorksCountBarProps {
  /** 服务端返回的任务总数（与 `excludeFailed=1` 同口径，含另一页签） */
  total: number;
  /** 已加载的任务条数（分页游标） */
  loadedTaskCount: number;
  /** 已加载页里已出图的作品数（按当前页签） */
  loadedWorksCount: number;
  /** 列表里尚未出图的任务数 */
  pendingCount: number;
  /** 当前页签是否为视频作品 */
  video: boolean;
  /** 是否有筛选条件生效（生效时 total 不等于当前视图数量） */
  filtered: boolean;
}

export function WorksCountBar({
  total,
  loadedTaskCount,
  loadedWorksCount,
  pendingCount,
  video,
  filtered,
}: WorksCountBarProps) {
  const unit = video ? '个视频' : '张作品';
  const fullyLoaded = loadedTaskCount >= total;
  return (
    <div className={WS_COUNT_ROW} data-testid="works-count-row">
      <span>
        {`${loadedWorksCount} ${unit}`}
        {!fullyLoaded && !filtered && (
          <em className={WS_COUNT_EXTRA}>
            {' · 已加载 '}
            {loadedTaskCount}
            {' / 共 '}
            {total}
            {' 个'}
          </em>
        )}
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
