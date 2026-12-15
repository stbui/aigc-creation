import { PlugZap, Settings2 } from 'lucide-react';
import { ActionButton, Separator, ToneBadge } from './components';
import { META } from './constants';
import { StorageStatusBadge } from './StorageStatusBadge';
import type { StorageBackendId, StorageBackendRow } from './types';
import { cn, probeMessage, vendorLabel } from './utils';

/** 主区事实格：标签轻、值重，四列只占一行。 */
function Fact({ label, value, first = false }: { label: string; value: string; first?: boolean }) {
  return (
    <div className={cn('min-w-0 px-5 py-3', !first && 'border-l border-border-row')}>
      <div className="text-[12px] text-ink-faint">{label}</div>
      <div className="mt-0.5 truncate text-[13px] font-medium text-foreground" title={value}>
        {value}
      </div>
    </div>
  );
}

/**
 * 页面主区：当前写入线路。
 *
 * 唯一使用 20px 标题与实心主按钮的区块，其余面板都降为 13/14px 与次级按钮。
 * 默认后端只决定新上传；历史素材仍按写入时的后端读取。
 */
export function StoragePrimaryLane({
  row,
  probing,
  busy,
  canProbe,
  canEdit,
  onProbe,
  onEdit,
}: {
  row: StorageBackendRow;
  probing: boolean;
  busy: boolean;
  canProbe: boolean;
  canEdit: boolean;
  onProbe: () => void;
  onEdit: () => void;
}) {
  const meta = META[row.backend as StorageBackendId] ?? META.local;
  const Icon = meta.icon;
  const vendor = vendorLabel(row.config.values);
  const message = probeMessage(row);
  const publicBase = String(row.config.values.publicBaseUrl ?? '').trim().replace(/\/+$/, '');
  const accessMode = row.config.values.accessMode === 'public' ? 'public' : 'signed';
  const expires = String(row.config.values.urlExpiresSeconds ?? '').trim();
  const endpoint =
    row.backend === 'local'
      ? publicBase || '/uploads（同源）'
      : row.endpoint || '尚未生成服务地址';

  const facts =
    row.backend === 'local'
      ? [
          { label: '读取方式', value: '静态直读' },
          { label: '存储位置', value: 'backend/uploads' },
          { label: '缩略图', value: '?w= 中间件生成' },
          { label: '凭据', value: '无需凭据' },
        ]
      : [
          { label: '读取方式', value: accessMode === 'public' ? '公共读直读' : '私有签名' },
          { label: '路径前缀', value: row.config.values.pathPrefix || 'huojue' },
          {
            label: '签名有效期',
            value: accessMode === 'public' ? '不签名' : expires ? `${expires} 秒` : '默认 7 天',
          },
          { label: '凭据', value: row.masked ?? '未配置' },
        ];

  return (
    <section
      data-testid="admin-storage-card"
      data-backend={row.backend}
      data-active="true"
      className="mb-4 overflow-hidden rounded-[8px] border border-ink-300 bg-surface"
    >
      <div className="flex items-start gap-4 px-5 py-5">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-[8px] border border-border-strong bg-surface-muted text-foreground">
          <Icon className="size-5" aria-hidden />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] font-medium text-ink-faint">当前写入线路</span>
            <ToneBadge tone="brand">
              <span data-testid="admin-storage-badge">当前写入</span>
            </ToneBadge>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h2 className="text-[20px] leading-7 font-semibold text-foreground">{meta.label}</h2>
            {vendor && <ToneBadge tone="neutral">{vendor}</ToneBadge>}
            <StorageStatusBadge row={row} />
          </div>
          <p className="mt-1 truncate font-mono text-[12px] leading-4 text-muted-foreground" title={endpoint}>
            {endpoint}
          </p>
          {message && !row.available && (
            <p className="mt-2 break-all rounded-[6px] border border-danger-border bg-danger-soft px-3 py-2 font-mono text-[12px] leading-4 text-destructive">
              {message}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {canProbe && row.configured && (
            <ActionButton variant="secondary" icon={PlugZap} disabled={probing} onClick={onProbe}>
              {probing ? '测试中…' : '连通性测试'}
            </ActionButton>
          )}
          {canEdit && (
            <ActionButton icon={Settings2} disabled={busy} onClick={onEdit}>
              {row.backend === 'local' ? '访问地址' : row.configured ? '编辑配置' : '配置后端'}
            </ActionButton>
          )}
        </div>
      </div>

      <Separator className="bg-border-row" />

      <div className="grid grid-cols-4">
        {facts.map((fact, index) => (
          <Fact key={fact.label} label={fact.label} value={fact.value} first={index === 0} />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-row bg-surface-hover px-5 py-2.5">
        <p className="text-[12px] leading-4 text-muted-foreground">
          凭据加密存储，页面即可配置；不读取环境变量，保存后即时生效。
        </p>
        <span className="text-[12px] leading-4 text-muted-foreground">新上传写入此线路</span>
      </div>
    </section>
  );
}
