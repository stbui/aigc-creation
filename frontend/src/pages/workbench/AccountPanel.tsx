import { useStore, type OverviewStore } from './hooks';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CapabilityGroup, CreditBalance } from '../../types/api';
import { formatCompactDateTime, groupNameOf, statusLabel } from './utils';
import { StateError, StateSkeleton } from './components';
import {
  WB_ACCOUNT_METRICS,
  WB_AVATAR,
  WB_FLOW_HEAD,
  WB_FLOW_TABLE_WRAP,
  WB_FLOW_TYPE,
  WB_FLOW_TYPE_EXPENSE,
  WB_LOGIN_PROMPT,
  WB_PANEL,
  WB_PANEL_RECENT,
  WB_PANEL_TITLE,
  WB_TABLE,
  WB_TABLE_EMPTY,
  WB_TD,
  WB_TH,
  WB_USER,
} from './classes';

/**
 * 账号和作品数据面板。
 *
 * 三格指标 + 最近任务表。未登录时只给登录入口，不发统计请求 ——
 * 加载 / 失败 / 无数据三态分开，失败可以原地重试。
 */
export interface WorkbenchAccountPanelProps {
  token: string | null;
  email: string | null;
  store: OverviewStore;
  balance: CreditBalance | null;
  groups: CapabilityGroup[];
  onRetry: () => void;
  onOpenLogin: () => void;
}

export function WorkbenchAccountPanel({
  token,
  email,
  store,
  balance,
  groups,
  onRetry,
  onOpenLogin,
}: WorkbenchAccountPanelProps) {
  const loading = useStore(store, (state) => state.loading);
  const error = useStore(store, (state) => state.error);
  const stats = useStore(store, (state) => state.stats);
  return (
    <article className={`${WB_PANEL} wb-account`} data-testid="workbench-panel-account">
      {!token ? (
        <div className={WB_LOGIN_PROMPT} data-testid="workbench-login-prompt">
          <p>登录后查看可用积分和创作消费</p>
          <button type="button" onClick={onOpenLogin}>登录查看</button>
        </div>
      ) : (
        <>
          <div className={WB_PANEL_TITLE}>
            <strong>账号与作品</strong>
            <Link to="/credits">
              积分明细 <ArrowRight size={12} aria-hidden />
            </Link>
          </div>
          <div className={WB_USER}>
            <span className={WB_AVATAR}>{(email?.[0] ?? 'U').toUpperCase()}</span>
            <span>{email}</span>
          </div>
          {loading ? (
            <StateSkeleton variant="panel" count={3} />
          ) : error ? (
            <StateError
              title="数据加载失败"
              desc="暂时无法获取账号与作品数据，请重试。"
              onRetry={onRetry}
              compact
            />
          ) : stats ? (
            <>
              <div className={WB_ACCOUNT_METRICS} data-testid="workbench-account-metrics">
                <div>
                  <span>可用积分</span>
                  <b>{balance?.balance ?? '—'}</b>
                  <span>累计获得 {balance?.totalEarned ?? 0}</span>
                </div>
                <div>
                  <span>任务总数</span>
                  <b>{stats.totals.tasks}</b>
                  <span>任务完成率 {stats.totals.successRate === null ? '—' : `${stats.totals.successRate}%`}</span>
                </div>
                <div>
                  <span>素材数量</span>
                  <b>{stats.totals.assets}</b>
                  <span>原始图片 {stats.totals.originals} · 生成图片 {stats.totals.generated}</span>
                </div>
              </div>
              <div className={WB_FLOW_HEAD}>
                <strong>最近任务</strong>
                <Link to="/works">查看全部</Link>
              </div>
              <div className={WB_FLOW_TABLE_WRAP}>
                <table className={WB_TABLE}>
                  <thead>
                    <tr><th className={WB_TH}>时间</th><th className={WB_TH}>创作工具</th><th className={WB_TH}>创作类型</th><th className={WB_TH}>状态</th></tr>
                  </thead>
                  <tbody>
                    {stats.recentTasks.slice(0, 4).map((t) => (
                      <tr key={t.id}>
                        <td className={WB_TD}>{formatCompactDateTime(t.createdAt)}</td>
                        <td className={WB_TD}>{t.name}</td>
                        <td className={WB_TD}><span className={`${WB_FLOW_TYPE} ${WB_FLOW_TYPE_EXPENSE}`}>{groupNameOf(t.capability, groups)}</span></td>
                        <td className={WB_TD}>{statusLabel(t.status)}</td>
                      </tr>
                    ))}
                    {stats.recentTasks.length === 0 && <tr><td colSpan={4} className={WB_TABLE_EMPTY}>暂无记录</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </>
      )}
    </article>
  );
}
