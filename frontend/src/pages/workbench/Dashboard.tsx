import { useStore, type OverviewStore } from './hooks';
import { DASH_TILES } from './constants';
import { StateError, StateSkeleton } from './components';
import {
  WB_CHART_TITLE,
  WB_DASHBOARD_CHIP,
  WB_DASHBOARD_HEAD,
  WB_DASHBOARD_HEAD_INNER,
  WB_DASHBOARD_STATS,
  WB_LOGIN_PROMPT,
  WB_PANEL,
  WB_TREND_BAR,
  WB_TREND_BAR_WRAP,
  WB_TREND_CHART,
  WB_TREND_COL,
  WB_TREND_COUNT,
  WB_TREND_DATE,
} from './classes';

/**
 * 数据看板：6 格指标 + 近 7 天产出柱图。
 *
 * 数值全部来自真实统计接口，无占位数字。柱高以近 7 天最大值为基准归一化，
 * 全 0 时用 1 兜底避免除零。
 */
export interface WorkbenchDashboardProps {
  token: string | null;
  store: OverviewStore;
  onRetry: () => void;
  onOpenLogin: () => void;
}

export function WorkbenchDashboard({
  token,
  store,
  onRetry,
  onOpenLogin,
}: WorkbenchDashboardProps) {
  const loading = useStore(store, (state) => state.loading);
  const error = useStore(store, (state) => state.error);
  const stats = useStore(store, (state) => state.stats);
  const max7d = Math.max(1, ...(stats?.last7Days ?? []).map((d) => d.count));

  return (
    <section className={`${WB_PANEL} wb-dashboard`} data-testid="workbench-panel-dashboard" aria-labelledby="wb-dashboard-title">
      {!token ? (
        <div className={WB_LOGIN_PROMPT} data-testid="workbench-login-prompt">
          <p>登录后查看创作数据</p>
          <button type="button" onClick={onOpenLogin}>登录查看</button>
        </div>
      ) : (
        <>
          <div className={WB_DASHBOARD_HEAD}>
            <div className={WB_DASHBOARD_HEAD_INNER}>
              <strong id="wb-dashboard-title">数据看板</strong>
              <span className={WB_DASHBOARD_CHIP}>统计区间：近 7 天</span>
            </div>
          </div>
          {loading ? (
            <StateSkeleton variant="panel" count={4} />
          ) : error ? (
            <StateError title="创作数据加载失败" desc="暂时无法获取创作数据，请重试。" onRetry={onRetry} compact />
          ) : stats ? (
            <>
              <div className={WB_DASHBOARD_STATS} data-testid="workbench-dashboard-stats">
                {DASH_TILES.map((t) => (
                  <div key={t.label}>
                    <span>{t.label}</span>
                    <b>{t.value(stats)}</b>
                  </div>
                ))}
              </div>
              <div className={WB_CHART_TITLE}>每日生成（近 7 天）</div>
              <div className={WB_TREND_CHART}>
                {stats.last7Days.map((d) => (
                  <div key={d.date} className={WB_TREND_COL}>
                    <span className={WB_TREND_COUNT}>{d.count > 0 ? d.count : ''}</span>
                    <span className={WB_TREND_BAR_WRAP}>
                      <span className={WB_TREND_BAR} style={{ height: `${Math.round((d.count / max7d) * 100)}%` }} />
                    </span>
                    <span className={WB_TREND_DATE}>{d.date.slice(5)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </>
      )}
    </section>
  );
}
