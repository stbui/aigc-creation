import { ToneBadge } from './components';
import { META } from './constants';
import type { AdminStorageStatus } from './types';
import { buildAddressExample, buildKeyExample } from './utils';

function Rule({
  index,
  title,
  code,
  note,
}: {
  index: number;
  title: string;
  code: string;
  note: string;
}) {
  return (
    <li className="border-b border-border-row pb-2.5 last:border-0 last:pb-0">
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-[12px] tabular-nums text-ink-faint">
          {String(index).padStart(2, '0')}
        </span>
        <span className="text-[13px] font-medium text-foreground">{title}</span>
      </div>
      <code className="mt-1 block break-all rounded-[4px] border border-border bg-surface-muted px-2 py-1.5 font-mono text-[12px] leading-4 text-foreground">
        {code}
      </code>
      <p className="mt-1 text-[12px] leading-4 text-muted-foreground">{note}</p>
    </li>
  );
}

/**
 * 地址生成规则的内容区（配置参考 → 地址规则）。
 *
 * 库里只存 key；域名、签名与缩略图参数可以更换，历史素材仍回到写入时的线路。
 */
export function StorageAddressRules({ status }: { status: AdminStorageStatus }) {
  const active = status.backends.find((item) => item.backend === status.active) ?? status.backends[0];
  if (!active) return null;
  const example = buildAddressExample(active.backend, active.config.values);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] leading-4 text-muted-foreground">
          storageKey 是唯一真相；域名与签名可随时更换，不刷库。
        </p>
        <ToneBadge tone="brand">{META[active.backend].label}</ToneBadge>
      </div>

      <ol className="mt-3 flex flex-col gap-2.5">
        <Rule
          index={1}
          title="写入时生成 key"
          code={buildKeyExample(active.backend, active.config)}
          note="按类目、年月与随机段生成；云端另加路径前缀，本地盘保持 /uploads 目录契约。"
        />
        <Rule index={2} title="下发访问地址" code={example.url} note={example.note} />
        <Rule
          index={3}
          title="读取历史素材"
          code="asset.storageBackend → 原后端重签"
          note="切换默认后端只决定新上传；旧素材仍从写入时的后端读取，不迁移、不改库。"
        />
      </ol>
    </div>
  );
}
