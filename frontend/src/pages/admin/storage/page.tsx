import {
  AdminPage,
  EmptyState,
  ListError,
  PageSkeleton,
  RefreshButton,
  SkeletonCards,
  SkeletonPanel,
  SkeletonStats,
  StaleError,
} from './components';
import { useAdmin } from './hooks';
import { StorageBackupLane } from './StorageBackupLane';
import { StorageCapacitySection } from './StorageCapacitySection';
import { StorageConfigDrawer } from './StorageConfigDrawer';
import { StoragePrimaryLane } from './StoragePrimaryLane';
import { StorageReference } from './StorageReference';
import { useList } from './useList';
import { useStorageActions } from './useStorageActions';

/**
 * 存储配置 (B-62/B-63)。
 *
 * 三层结构：
 *   1. 主区 —— 当前写入线路，唯一使用大标题与实心主按钮；
 *   2. 次区 —— 素材容量与非默认线路，行内指标与紧凑操作；
 *   3. 参考区 —— 云端接入、地址规则与厂商差异，收进页签。
 *
 * 容量统计复用素材域 `GET /admin/assets/stats`（后台唯一的容量事实源），
 * 不在存储域另写一份聚合。
 */
export function AdminStoragePage() {
  const { can } = useAdmin();
  const { data, loading, error, reload } = useList(can('asset.read'));
  const actions = useStorageActions(reload);

  if (loading && !data) {
    return (
      <PageSkeleton
        title="存储配置"
        description="素材写入与读取的唯一配置入口。切换默认后端只影响新上传；历史素材按写入时的后端读取。"
        actions={<RefreshButton disabled />}
        body={
          <>
            <SkeletonPanel rows={4} />
            <SkeletonStats count={4} />
            <SkeletonCards count={2} />
          </>
        }
      />
    );
  }
  if (error && !data) return <ListError error={error} onRetry={() => void reload()} />;
  if (!data) return <EmptyState title="暂无存储后端信息" />;

  const { status, stats } = data;
  const activeRow = status.backends.find((item) => item.active) ?? status.backends[0];
  const backupRow = status.backends.find((item) => !item.active);
  const cloudRow = status.backends.find((item) => item.backend === 's3');

  if (!activeRow) return <EmptyState title="暂无存储后端信息" />;

  return (
    <AdminPage
      title="存储配置"
      description="素材写入与读取的唯一配置入口。切换默认后端只影响新上传；历史素材按写入时的后端读取。"
      actions={<RefreshButton loading={loading} onRefresh={reload} />}
    >
      {error && <StaleError error={error} onRetry={() => void reload()} />}

      <StoragePrimaryLane
        row={activeRow}
        probing={actions.probing === activeRow.backend}
        busy={actions.busy}
        canProbe={can('channel.test')}
        canEdit={status.editable && can('setting.write')}
        onProbe={() => void actions.probe(activeRow.backend)}
        onEdit={() => actions.openEditor(activeRow.backend, activeRow.config)}
      />

      <div className="mb-4 grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] items-start gap-4">
        <StorageCapacitySection stats={stats} />
        {backupRow && (
          <StorageBackupLane
            row={backupRow}
            probing={actions.probing === backupRow.backend}
            busy={actions.busy}
            canProbe={can('channel.test')}
            canSwitch={can('setting.write')}
            canEdit={status.editable && can('setting.write')}
            onProbe={() => void actions.probe(backupRow.backend)}
            onSwitch={() => void actions.doSwitch(backupRow.backend)}
            onEdit={() => actions.openEditor(backupRow.backend, backupRow.config)}
          />
        )}
      </div>

      <StorageReference status={status} cloudRow={cloudRow} />

      {actions.editing && (
        <StorageConfigDrawer
          backend={actions.editing.backend}
          view={actions.editing.view}
          open
          saving={actions.busy}
          testing={actions.testing}
          onClose={actions.closeEditor}
          onSubmit={(values) => void actions.doSave(values)}
          onTest={actions.testDraft}
        />
      )}
    </AdminPage>
  );
}
