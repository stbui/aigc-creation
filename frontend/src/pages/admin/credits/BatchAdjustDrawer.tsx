import { useMemo, useState } from 'react';
import { ActionButton, AdminDataTable, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, FormField, StatusTag, TextField, type AdminColumn } from './components';
import { adminCreditsApi } from './api';
import { useDiscardConfirm, useToast, useUnsavedGuard } from './hooks';
import { useStableIdempotencyKey } from './useStableIdempotencyKey';
import type { BatchAdjustResult, BatchAdjustRow } from './constants';
import type { AdminCreditRow } from './types';

export function BatchAdjustDrawer({ open, users, onClose, onDone }: { open: boolean; users: AdminCreditRow[]; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [delta, setDelta] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<BatchAdjustResult | null>(null);
  const amount = Number(delta);
  const valid = Number.isInteger(amount) && amount !== 0 && users.length > 0;
  const dirty = !result && Boolean(delta.trim() || reason.trim());
  useUnsavedGuard(open && dirty);
  const items = useMemo(() => valid ? users.map((user) => ({ userId: user.userId, delta: amount })) : [], [amount, users, valid]);
  const idempotencyKey = useStableIdempotencyKey(open, JSON.stringify({ items, reason: reason.trim() }));
  const close = () => { if (busy) return; setDelta(''); setReason(''); setResult(null); onClose(); };
  const requestClose = useDiscardConfirm(open && dirty, close);
  const submit = async () => {
    if (!valid) { toast.warning('调整数量必须是非零整数'); return; }
    setBusy(true);
    try {
      const response = await adminCreditsApi.batchAdjust({ items, ...(reason.trim() ? { reason: reason.trim() } : {}), idempotencyKey });
      setResult(response);
      if (response.failed === 0) toast.success(`已调整 ${response.succeeded} 个账号`);
      else toast.warning(`成功 ${response.succeeded} 个，失败 ${response.failed} 个`);
    } catch (error) { toast.error(error instanceof Error ? error.message : '批量调整失败'); }
    finally { setBusy(false); }
  };
  const resultColumns: Array<AdminColumn<BatchAdjustRow>> = [
    { key: 'userId', title: '账号 ID', render: (row) => <code className="font-mono text-[12px] text-muted-foreground">{row.userId}</code> },
    { key: 'status', title: '结果', width: 90, render: (row) => <StatusTag status={row.success ? 'succeeded' : 'failed'} label={row.success ? '成功' : '失败'} tone={row.success ? 'success' : 'danger'} /> },
    { key: 'message', title: '说明', render: (row) => <span className="text-[12px] text-muted-foreground">{row.message ?? (row.balance === undefined ? '—' : `余额 ${row.balance}`)}</span> },
  ];
  return <Dialog open={open} onOpenChange={(next) => !next && requestClose()}>
    <DialogContent className="max-w-[720px]">
      <DialogHeader><DialogTitle>批量调整积分</DialogTitle><DialogDescription className="sr-only">调整已选账号的积分</DialogDescription></DialogHeader>
      {result ? <AdminDataTable rows={result.results} columns={resultColumns} rowKey={(row) => row.userId} density="compact" emptyText="暂无结果" /> : <div className="flex flex-col gap-4">
        <FormField label={`已选账号（${users.length} 个）`}><div className="max-h-32 overflow-y-auto rounded-md border border-border px-3 py-2 text-[13px] text-muted-foreground">{users.map((user) => user.email).join('、')}</div></FormField>
        <FormField label="调整数量" hint="示例：100 表示增加，-50 表示扣减。"><TextField value={delta} onChange={setDelta} placeholder="输入积分数量" inputMode="numeric" ariaLabel="调整数量" /></FormField>
        <FormField label="备注"><TextField value={reason} onChange={setReason} placeholder="选填" ariaLabel="备注" /></FormField>
      </div>}
      <DialogFooter><ActionButton variant="secondary" onClick={requestClose} disabled={busy}>{result ? '关闭' : '取消'}</ActionButton>{result ? <ActionButton onClick={onDone}>完成</ActionButton> : <ActionButton onClick={() => void submit()} disabled={!valid || busy}>{busy ? '提交中…' : `提交 ${users.length} 个`}</ActionButton>}</DialogFooter>
    </DialogContent>
  </Dialog>;
}
