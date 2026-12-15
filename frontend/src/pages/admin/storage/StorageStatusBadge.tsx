import { CheckCircle2, XCircle } from 'lucide-react';
import { ToneBadge } from './components';
import type { StorageBackendRow } from './types';

/** 后端健康徽标：运行正常 / 探测失败 / 未配置。 */
export function StorageStatusBadge({ row }: { row: StorageBackendRow }) {
  if (row.available) {
    return (
      <ToneBadge tone="success">
        <CheckCircle2 className="mr-1 size-3" aria-hidden />
        运行正常{row.probeLatencyMs ? ` · ${row.probeLatencyMs}ms` : ''}
      </ToneBadge>
    );
  }
  if (row.configured) {
    return (
      <ToneBadge tone="danger">
        <XCircle className="mr-1 size-3" aria-hidden />
        探测失败
      </ToneBadge>
    );
  }
  return <ToneBadge tone="neutral">未配置</ToneBadge>;
}
