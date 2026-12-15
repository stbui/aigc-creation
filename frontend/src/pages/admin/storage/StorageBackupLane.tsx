import { ArrowLeftRight, PlugZap, Settings2 } from 'lucide-react';
import { ActionButton, IconButton, Separator, ToneBadge } from './components';
import { META } from './constants';
import { StorageStatusBadge } from './StorageStatusBadge';
import type { StorageBackendId, StorageBackendRow } from './types';
import { cn, vendorLabel } from './utils';

/**
 * 次区：非默认线路。
 *
 * 只保留身份、状态、三项连接事实与动作；容量与详尽配置回主区或抽屉，
 * 避免与当前写入线路争夺注意力。
 */
export function StorageBackupLane({
  row,
  probing,
  busy,
  canProbe,
  canSwitch,
  canEdit,
  onProbe,
  onSwitch,
  onEdit,
}: {
  row: StorageBackendRow;
  probing: boolean;
  busy: boolean;
  canProbe: boolean;
  canSwitch: boolean;
  canEdit: boolean;
  onProbe: () => void;
  onSwitch: () => void;
  onEdit: () => void;
}) {
  const meta = META[row.backend as StorageBackendId] ?? META.local;
  const Icon = meta.icon;
  const vendor = vendorLabel(row.config.values);
  const publicBase = String(row.config.values.publicBaseUrl ?? '').trim().replace(/\/+$/, '');
  const accessMode = row.config.values.accessMode === 'public' ? 'public' : 'signed';
  const endpoint =
    row.backend === 'local' ? publicBase || '/uploads（同源）' : row.endpoint || '尚未生成服务地址';

  const facts =
    row.backend === 'local'
      ? [
          { label: '访问基址', value: endpoint, mono: true },
          { label: '读取方式', value: '静态直读' },
          { label: '凭据', value: '无需凭据' },
        ]
      : [
          { label: '服务地址', value: endpoint, mono: true },
          { label: '读取方式', value: accessMode === 'public' ? '公共读直读' : '私有签名' },
          { label: '凭据', value: row.masked ?? '未配置', mono: Boolean(row.masked) },
        ];

  return (
    <section
      data-testid="admin-storage-card"
      data-backend={row.backend}
      data-active="false"
      className="mb-0 flex flex-col overflow-hidden rounded-[8px] border border-border bg-surface-hover"
    >
      <div className="flex items-start gap-3 px-4 py-3.5">
        <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-[6px] border border-border bg-card text-ink-soft">
          <Icon className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-[14px] leading-5 font-semibold text-foreground">{meta.label}</h3>
            {vendor && <ToneBadge tone="neutral">{vendor}</ToneBadge>}
          </div>
          <p className="mt-0.5 text-[12px] leading-4 text-muted-foreground">
            {row.configured ? '承接历史素材，不接收新上传' : '未参与写入与读取'}
          </p>
        </div>
        <StorageStatusBadge row={row} />
      </div>

      <Separator className="bg-border-row" />

      <div className="flex flex-1 flex-col gap-3 px-4 py-3">
        <dl className="flex flex-col gap-1.5">
          {facts.map((fact) => (
            <div key={fact.label} className="flex items-baseline justify-between gap-3">
              <dt className="shrink-0 text-[12px] text-ink-faint">{fact.label}</dt>
              <dd
                className={cn('min-w-0 truncate text-[12px] text-foreground', fact.mono && 'font-mono')}
                title={fact.value}
              >
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>

        {!row.configured && row.backend !== 'local' && (
          <div
            data-testid="admin-storage-setup"
            className="rounded-[6px] border border-border bg-card px-3 py-2"
          >
            <p className="text-[12px] leading-4 text-muted-foreground">
              先安装官方 SDK，再点「配置后端」填写连接信息。
            </p>
            <code
              data-testid="admin-storage-sdk"
              className="mt-1 block break-all font-mono text-[12px] leading-4 text-foreground"
            >
              {meta.sdk}
            </code>
          </div>
        )}
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border-row px-4 py-2.5">
        <span className="text-[12px] text-muted-foreground">
          {row.configured ? '只影响读取' : '启用后可切换'}
        </span>
        <div className="flex items-center gap-1.5">
          {canProbe && row.configured && (
            <IconButton
              icon={PlugZap}
              label="连通性测试"
              title={probing ? '测试中…' : '连通性测试'}
              size="sm"
              disabled={probing}
              onClick={onProbe}
            />
          )}
          {canEdit && (
            <ActionButton
              variant={!row.configured && row.backend !== 'local' ? 'default' : 'secondary'}
              icon={Settings2}
              disabled={busy}
              onClick={onEdit}
            >
              {row.backend === 'local' ? '访问地址' : row.configured ? '编辑配置' : '配置后端'}
            </ActionButton>
          )}
          {canSwitch && row.configured && (
            <ActionButton variant="secondary" icon={ArrowLeftRight} disabled={busy} onClick={onSwitch}>
              设为默认
            </ActionButton>
          )}
        </div>
      </div>
    </section>
  );
}
