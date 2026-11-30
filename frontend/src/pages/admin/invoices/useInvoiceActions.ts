import { useRef, useState } from 'react';
import { adminInvoicesApi } from './api';
import { useToast } from './hooks';
import type { AdminInvoice } from './types';

type InvoiceActionKind = 'issue' | 'reject' | 'redFlush';

interface UseInvoiceActionsOptions {
  /** 写成功后刷新列表（`useList().reload`） */
  reload: () => void;
}

/**
 * 发票的三条写路径：开具 / 驳回 / 冲红登记（领域动作，不套 CRUD 名）。
 *
 * 三条都是「改发票状态」而非改字段（开具不可逆、驳回留因、冲红固化台账），
 * 故保留领域名。共用一把 `useRef` 互斥锁：连点或跨动作不会并发落库。
 *
 * 「待确认动作」与「原因输入」由本 hook 持有：确认弹框关闭即清空目标，打开新的
 * 动作时原因清空。驳回 / 冲红要求原因非空 —— 空原因直接拦在提交前，不落请求。
 */
export function useInvoiceActions({ reload }: UseInvoiceActionsOptions) {
  const toast = useToast();
  const [action, setAction] = useState<{ kind: InvoiceActionKind; row: AdminInvoice } | null>(
    null,
  );
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  const open = (kind: InvoiceActionKind, row: AdminInvoice) => {
    setAction({ kind, row });
    setReason('');
  };
  const close = () => setAction(null);

  const run = async () => {
    if (!action || lock.current) return;
    const trimmed = reason.trim();
    if (action.kind !== 'issue' && !trimmed) {
      toast.warning(action.kind === 'reject' ? '请填写驳回原因' : '请填写冲红原因');
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      if (action.kind === 'issue') {
        const r = await adminInvoicesApi.issue(action.row.id);
        toast.success(`已开具 ${r.invoiceNo}`);
      } else if (action.kind === 'reject') {
        await adminInvoicesApi.reject(action.row.id, trimmed);
        toast.success('已驳回，原因会展示给用户');
      } else {
        await adminInvoicesApi.redFlush(action.row.id, trimmed);
        toast.success('已登记冲红，发票历史与原因已保留');
      }
      setAction(null);
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '操作失败');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const preview = (row: AdminInvoice) => {
    void adminInvoicesApi
      .preview(row.id)
      .catch((e: Error) => toast.error(e.message));
  };

  return { action, reason, setReason, busy, open, close, run, preview };
}