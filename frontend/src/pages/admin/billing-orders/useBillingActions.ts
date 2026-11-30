import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { adminBillingOrdersApi } from './api';
import { useSelectionPrune, useToast } from './hooks';
import { toCredits } from './utils';
import type { BillingBatchResolveResult, BillingOrderView } from './types';

/** 人工核对只做两件事：按现有用量结算、全额退款。金额口径由计费服务决定，页面不重算。 */
export type ResolveAction = 'settle' | 'refund';

interface UseBillingActionsOptions {
  detailId: string | null;
  setDetailId: (id: string | null) => void;
  rows: BillingOrderView[];
  reload: () => void | Promise<unknown>;
  selected: string[];
  setSelected: Dispatch<SetStateAction<string[]>>;
  /** 深链 `intent=refund` 时预选退款动作（只预选，不自动提交）。 */
  intent?: string | null;
  /** 核对完成后回跳来源页（任务 / 工作台）。 */
  onReturnToSource?: (doneKey: string) => void;
}

/**
 * 账单的人工核对与批量核对：抽屉开关、勾选裁剪、写操作与提交互斥集中在此。
 *
 * 单条与批量共用一个 `busyRef` 互斥 —— 同一时刻只允许一笔资金处置在飞，
 * 连点不会造成重复结算 / 退款。「已选 N 条」始终与当前屏幕一致：换筛选、
 * 翻页或刷新后，把不可见或已不可核对的旧勾选剔掉。
 *
 * 详情的取数不在这里：由 `ShowView` 走 `useDetailData` 的懒加载生命周期。本 hook
 * 只管 `detailId` 何时开合，以及处置动作提交后如何收尾（刷新列表、清草稿、回跳）。
 */
export function useBillingActions({
  detailId,
  setDetailId,
  rows,
  reload,
  selected,
  setSelected,
  intent,
  onReturnToSource,
}: UseBillingActionsOptions) {
  const toast = useToast();

  const [action, setAction] = useState<ResolveAction>('settle');
  const [reason, setReason] = useState('');
  const [resolving, setResolving] = useState(false);

  const [batchOpen, setBatchOpen] = useState(false);
  const [batchBusy, setBatchBusy] = useState(false);
  const [batchReason, setBatchReason] = useState('');
  const [batchResults, setBatchResults] = useState<BillingBatchResolveResult['results'] | null>(
    null,
  );

  const busyRef = useRef(false);
  const returnRef = useRef(onReturnToSource);
  returnRef.current = onReturnToSource;

  // 勾选裁剪：只对当前页可见行有效。
  const visibleIds = useMemo(() => rows.map((row) => row.id), [rows]);
  useSelectionPrune(setSelected, visibleIds);
  // 处置完成或刷新后，再剔除已不可核对的旧选中项。
  useEffect(() => {
    const reviewable = new Set(rows.filter((row) => row.reviewable).map((row) => row.id));
    setSelected((current) => {
      const next = current.filter((id) => reviewable.has(id));
      return next.length === current.length ? current : next;
    });
  }, [rows, setSelected]);

  const closeDetail = useCallback(() => {
    setDetailId(null);
    setAction('settle');
    setReason('');
  }, [setDetailId]);

  /** 打开详情时重置动作草稿，避免上一条记录的依据残留被误提交。 */
  const openDetail = useCallback(
    (row: BillingOrderView) => {
      setAction('settle');
      setReason('');
      setDetailId(row.id);
    },
    [setDetailId],
  );

  // 从任务 / 工作台带 intent 进来时预选动作；只预选、不自动提交，
  // 且以「抽屉已打开」为门槛 —— 否则 openDetail 的重置会把预选冲掉。
  useEffect(() => {
    if (detailId && intent === 'refund') setAction('refund');
  }, [detailId, intent]);

  const runResolve = useCallback(
    async (id: string) => {
      const note = reason.trim();
      if (!note) {
        toast.error('请填写核对依据');
        return;
      }
      if (busyRef.current) return;
      busyRef.current = true;
      setResolving(true);
      try {
        const next = await adminBillingOrdersApi.resolve(id, action, note);
        toast.success(
          action === 'refund'
            ? `已全额退款：${toCredits(next.refundedAmountMicrocredits)} 积分`
            : `已按现有用量结算：${toCredits(next.actualAmountMicrocredits)} 积分`,
        );
        await reload();
        const doneKey = action === 'refund' ? 'billing_refunded' : 'billing_settled';
        closeDetail();
        returnRef.current?.(doneKey);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : '核对失败');
      } finally {
        busyRef.current = false;
        setResolving(false);
      }
    },
    [action, reason, reload, closeDetail, toast],
  );

  /** 批量核对：逐条独立处置，失败的条目带原因回显。 */
  const runBatchResolve = useCallback(async () => {
    if (selected.length === 0 || busyRef.current) return;
    const note = batchReason.trim();
    if (!note) {
      toast.error('请填写核对依据');
      return;
    }
    busyRef.current = true;
    setBatchBusy(true);
    setBatchResults(null);
    try {
      const result = await adminBillingOrdersApi.batchResolve(selected, action, note);
      setBatchResults(result.results);
      if (result.failed === 0) {
        toast.success(`已核对 ${result.resolved} 条账单`);
        setSelected([]);
        setBatchReason('');
        setBatchOpen(false);
      } else {
        toast.error(`已核对 ${result.resolved} 条，${result.failed} 条失败（见下方明细）`);
      }
      await reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '批量核对失败');
    } finally {
      busyRef.current = false;
      setBatchBusy(false);
    }
  }, [selected, action, batchReason, reload, setSelected, toast]);

  const openBatch = useCallback(() => {
    setBatchResults(null);
    setBatchReason('');
    setBatchOpen(true);
  }, []);
  const closeBatch = useCallback(() => setBatchOpen(false), []);

  return {
    action,
    setAction,
    reason,
    setReason,
    resolving,
    openDetail,
    closeDetail,
    runResolve,
    batchOpen,
    batchBusy,
    batchReason,
    setBatchReason,
    batchResults,
    openBatch,
    closeBatch,
    runBatchResolve,
  };
}
