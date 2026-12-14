import { useStore, type OverviewStore } from './hooks';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { assetThumbUrl } from './api';
import { formatCompactDateTime, statusLabel } from './utils';
import { CapabilityIcon, StateError, StateSkeleton } from './components';
import {
  WB_JOBS_EMPTY,
  WB_JOBS_LIST,
  WB_JOB,
  WB_JOB_COPY,
  WB_JOB_NAME,
  WB_JOB_STATUS,
  WB_JOB_STATUS_COMPLETED,
  WB_JOB_STATUS_FAILED,
  WB_JOB_STATUS_PROCESSING,
  WB_JOB_THUMB,
  WB_JOB_TIME,
  WB_LOGIN_PROMPT,
  WB_PANEL,
  WB_PANEL_RECENT,
  WB_PANEL_TITLE,
} from './classes';

/**
 * 最近任务面板。
 *
 * 最多 4 条，缩略图取任务快照；没有记录时给去工作台的提示，不是空白面板。
 */
export interface WorkbenchRecentPanelProps {
  token: string | null;
  store: OverviewStore;
  onRetry: () => void;
  onOpenLogin: () => void;
}

const STATUS_CLASS = {
  completed: WB_JOB_STATUS_COMPLETED,
  failed: WB_JOB_STATUS_FAILED,
  processing: WB_JOB_STATUS_PROCESSING,
} as const;

export function WorkbenchRecentPanel({
  token,
  store,
  onRetry,
  onOpenLogin,
}: WorkbenchRecentPanelProps) {
  const loading = useStore(store, (state) => state.loading);
  const error = useStore(store, (state) => state.error);
  const recentTasks = useStore(store, (state) => state.stats?.recentTasks);
  return (
    <article className={`${WB_PANEL} ${WB_PANEL_RECENT}`} data-testid="workbench-panel-recent">
      {!token ? (
        <div className={WB_LOGIN_PROMPT} data-testid="workbench-login-prompt">
          <p>登录后保存和查看最近任务</p>
          <button type="button" onClick={onOpenLogin}>登录查看</button>
        </div>
      ) : (
        <>
          <div className={WB_PANEL_TITLE}>
            <strong>最近任务</strong>
            <Link to="/works">
              查看全部作品 <ArrowRight size={12} aria-hidden />
            </Link>
          </div>
          {loading ? (
            <StateSkeleton variant="row" count={3} />
          ) : error ? (
            <StateError title="最近任务加载失败" desc="暂时无法获取最近任务，请重试。" onRetry={onRetry} compact />
          ) : recentTasks && recentTasks.length > 0 ? (
            <div className={WB_JOBS_LIST}>
              {recentTasks.slice(0, 4).map((t) => {
                const tone =
                  t.status === 'succeeded'
                    ? 'completed'
                    : t.status === 'failed'
                      ? 'failed'
                      : 'processing';
                return (
                  <Link key={t.id} className={`${WB_JOB} wb-job`} to="/works">
                    <span className={WB_JOB_THUMB}>
                      {t.thumbnailUrl ? <img src={assetThumbUrl(t.thumbnailUrl, 96)} alt="" loading="lazy" /> : <CapabilityIcon id={t.capability} size={18} />}
                    </span>
                    <span className={WB_JOB_COPY}>
                      <b className={WB_JOB_NAME}>{t.name}</b>
                      <span className={WB_JOB_TIME}>{formatCompactDateTime(t.createdAt, { fallback: '' })}</span>
                    </span>
                    <span className={`${WB_JOB_STATUS} ${STATUS_CLASS[tone]}`}>{statusLabel(t.status)}</span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className={WB_JOBS_EMPTY}>暂无生成记录。去工作台开始创作。</div>
          )}
        </>
      )}
    </article>
  );
}
