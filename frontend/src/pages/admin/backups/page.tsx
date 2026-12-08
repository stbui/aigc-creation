import { useState } from 'react';
import { DatabaseBackup, Trash2 } from 'lucide-react';
import {
  AdminPage,
  ActionButton,
  ListError,
  PageSkeleton,
  RefreshButton,
  StaleError,
} from './components';
import { useAdmin } from './hooks';
import { DEFAULT_KEEP_COUNT } from './constants';
import { BackupHealth } from './BackupHealth';
import { BackupCleanupLog } from './BackupCleanupLog';
import { BackupRunConfirm } from './BackupRunConfirm';
import { BackupPruneConfirm } from './BackupPruneConfirm';
import { ListView } from './ListView';
import { useList } from './useList';
import { useBackupActions } from './useBackupActions';

/**
 * 数据备份（`/admin/backups`）。
 *
 * ## 三条硬约束
 *
 * 1. **未验证的备份不可下载**（B-97）。下载入口只在 `row.verified` 时出现，
 *    未验证的显示为置灰文字并说明原因，而不是给一个点了报错的按钮。
 * 2. **手动备份保留备份记录**。`backup.run` 属高危权限，执行结果进入备份列表。
 * 3. **删除单份备份直接执行**，按产品要求不再弹二次确认（确认弹窗只留给
 *    「保留份数清理」这种批量不可逆操作）。
 *
 * ## 模块划分
 *
 * 取数与筛选在 `useList`，写操作在 `useBackupActions`（立即备份 / 验证 / 下载 /
 * 删除 / 清理都是领域动作，保留领域名、不套 CRUD 名）；列表是 `ListView` 板块
 * 视图，健康度 / 清理留痕 / 两个确认弹窗各自独立。
 */
export function AdminBackupPage() {
  const { can } = useAdmin();

  const list = useList();
  const actions = useBackupActions({ reload: list.reload });

  const [pruneOpen, setPruneOpen] = useState(false);
  const [keepCount, setKeepCount] = useState(DEFAULT_KEEP_COUNT);
  const [runOpen, setRunOpen] = useState(false);
  const [expanded, setExpanded] = useState<string[]>([]);

  /*
   * 页头照常渲染：加载期间标题与动作区就该在位。
   * 骨架与真实版面同构：5 张统计卡 + 列表与留痕两块面板。
   */
  if (list.loading && !list.rows.length) {
    return (
      <PageSkeleton
        title="数据备份"
        description="数据库定期全量备份 · 每份备份须通过恢复验证后才可下载"
        stats={5}
        panels={2}
        panelRows={5}
      />
    );
  }
  if (list.error && !list.rows.length) {
    return <ListError error={list.error} onRetry={() => void list.reload()} />;
  }

  const runBackup = async () => {
    await actions.run();
    setRunOpen(false);
  };

  const doPrune = async () => {
    if (await actions.prune(keepCount)) setPruneOpen(false);
  };

  return (
    <AdminPage
      title="数据备份"
      description="数据库定期全量备份 · 每份备份须通过恢复验证后才可下载"
      actions={
        <>
          <RefreshButton loading={list.loading} onRefresh={() => void list.reload()} />
          {can('backup.run') ? (
            <>
              <ActionButton
                variant="secondary"
                size="sm"
                icon={Trash2}
                onClick={() => setPruneOpen(true)}
                disabled={actions.busy || list.rows.length === 0}
              >
                保留份数清理
              </ActionButton>
              <ActionButton
                variant="default"
                size="sm"
                icon={DatabaseBackup}
                onClick={() => setRunOpen(true)}
                disabled={actions.busy}
              >
                {actions.busy ? '备份中…' : '立即备份'}
              </ActionButton>
            </>
          ) : null}
        </>
      }
    >
      <BackupHealth stats={list.stats} />

      {/* 刷新失败但手上还有上一次的数据: 备份是出事时才来的页面, 更不能假装数据是新的 */}
      {list.error && <StaleError error={list.error} onRetry={() => void list.reload()} />}

      <ListView
        filteredRows={list.filteredRows}
        filter={list.filter}
        onFilterChange={list.setFilter}
        onClearFilter={list.resetFilter}
        loading={list.loading}
        error={list.error}
        canRun={can('backup.run')}
        busy={actions.busy}
        expanded={expanded}
        onExpandedChange={setExpanded}
        onVerify={(row) => void actions.verify(row)}
        onDownload={(row) => void actions.download(row)}
        onDelete={(row) => void actions.remove(row)}
        onRetry={() => void list.reload()}
        onRunBackup={() => setRunOpen(true)}
      />

      <BackupCleanupLog logs={list.logs} />

      <BackupRunConfirm
        open={runOpen}
        busy={actions.busy}
        stats={list.stats}
        onCancel={() => setRunOpen(false)}
        onConfirm={() => void runBackup()}
      />

      <BackupPruneConfirm
        open={pruneOpen}
        keepCount={keepCount}
        rowCount={list.rows.length}
        busy={actions.busy}
        onKeepCountChange={setKeepCount}
        onCancel={() => setPruneOpen(false)}
        onConfirm={() => void doPrune()}
      />
    </AdminPage>
  );
}
