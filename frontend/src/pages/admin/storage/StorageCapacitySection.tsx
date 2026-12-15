import { Meter, Notice, Panel, StatCards } from './components';
import type { AdminAssetStats, DistributionRow } from './types';
import { buildDistributionRows, formatBytes, formatNumber } from './utils';

/** 占比按**条数**算：素材域只下发按条数的分组，不用字节反推假总量。 */
function Distribution({ title, rows, total }: { title: string; rows: DistributionRow[]; total: number }) {
  return (
    <div className="min-w-0">
      <div className="mb-2 text-[12px] text-ink-faint">{title}</div>
      <div className="flex flex-col gap-2.5">
        {rows.map((row) => {
          const percent = total > 0 ? (row.count / total) * 100 : 0;
          return (
            <div key={row.key} data-testid="admin-storage-dist-row" data-key={row.key}>
              <div className="flex items-baseline justify-between gap-3 text-[12px] leading-4">
                <span className="truncate text-foreground">{row.label}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {formatNumber(row.count)} 条 · {Math.round(percent)}%
                </span>
              </div>
              <Meter className="mt-1.5" value={percent} decorative />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * 次区：容量与分布。
 *
 * 指标用紧凑行内样式，不与主区的当前线路争夺视觉权重；分布作为指标的补充。
 * 数据源是素材域 `GET /admin/assets/stats`，没有 asset.read 时只提示权限边界。
 */
export function StorageCapacitySection({ stats }: { stats: AdminAssetStats | null }) {
  if (!stats) {
    return (
      <div className="mb-0">
        <Notice tone="info" title="容量概览需要素材读取权限" className="mb-0">
          当前账号没有 asset.read，已隐藏容量与分布；后端状态、配置与连通性测试不受影响。
        </Notice>
      </div>
    );
  }

  const hiddenCount = stats.byStatus.hidden ?? 0;
  const cloudCount = stats.byBackend.s3 ?? 0;
  const cloudShare = stats.total > 0 ? Math.round((cloudCount / stats.total) * 100) : 0;
  const { backendRows, kindRows, statusRows } = buildDistributionRows(stats);

  return (
    <Panel
      title="素材容量"
      note="与「素材管理」同源；按素材记录统计，不含未入库的孤儿文件。"
      className="mb-0"
      extra={<span className="text-[12px] tabular-nums text-ink-faint">共 {formatNumber(stats.total)} 条</span>}
    >
      <StatCards
        inline
        columns={4}
        items={[
          {
            key: 'bytes',
            label: '已占用',
            value: formatBytes(stats.totalBytes),
            hint: `${formatNumber(stats.total)} 个文件`,
          },
          {
            key: 'assets',
            label: '素材记录',
            value: formatNumber(stats.total),
            hint: stats.total > 0 ? `均 ${formatBytes(stats.totalBytes / stats.total)} / 个` : '暂无素材',
          },
          {
            key: 'cloud',
            label: '云端承接',
            value: stats.total > 0 ? `${cloudShare}%` : '—',
            hint: `${formatNumber(cloudCount)} 条在云端`,
          },
          {
            key: 'hidden',
            label: '下架仍占用',
            value: formatNumber(hiddenCount),
            hint: '不删除文件',
            tone: hiddenCount > 0 ? 'warn' : undefined,
          },
        ]}
      />

      <div className="mt-4 border-t border-border-row pt-3.5">
        <h3 className="text-[13px] font-semibold text-foreground">容量分布</h3>
        <div className="mt-2.5 grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(190px,1fr))]">
          <Distribution title="按写入后端" rows={backendRows} total={stats.total} />
          <Distribution title="按素材来源" rows={kindRows} total={stats.total} />
          <Distribution title="按上架状态" rows={statusRows} total={stats.total} />
        </div>
      </div>

      <p className="mt-3 border-t border-border-row pt-2.5 text-[12px] leading-4 text-muted-foreground">
        每条素材写入时记录 <code className="font-mono">storageBackend</code>
        ；切换默认后端不改变已有素材的读取位置，也不迁移文件。
      </p>
    </Panel>
  );
}
