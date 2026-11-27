import { useCallback, useEffect, useState } from 'react';
import { adminTicketsApi } from './api';
import { useAdmin, useAdminDetailParam, useDiscardConfirm, useToast, useUnsavedGuard } from './hooks';
import type {
  AdminTicketAssignee,
  AdminTicketDetail,
  AdminTicketRow,
  TicketStatus,
} from './types';
import { transitionLabel } from './utils';

interface UseTicketActionsOptions {
  /** 列表刷新：流转 / 指派 / 认领后列表与详情必须同源更新 */
  reload: () => void;
  /** 当前页工单，用于详情抽屉的上一条 / 下一条 */
  items: AdminTicketRow[];
}

/**
 * 工单详情抽屉与写操作。
 *
 * 详情 id 走地址栏（`useAdminDetailParam`）：刷新、分享链接都能回到同一张
 * 工单。回复草稿的未发送确认由 `useDiscardConfirm` / `useUnsavedGuard` 兜住。
 */
export function useTicketActions({ reload, items }: UseTicketActionsOptions) {
  const toast = useToast();
  const { can, me } = useAdmin();
  const [detailId, setDetailId] = useAdminDetailParam();
  const [detail, setDetail] = useState<AdminTicketDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [assignees, setAssignees] = useState<AdminTicketAssignee[]>([]);
  const [transferOpen, setTransferOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const loadDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    setDetailError(null);
    try {
      setDetail(await adminTicketsApi.detail(id));
    } catch (e) {
      setDetailError(e instanceof Error ? e.message : '工单详情加载失败');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!detailId) {
      setDetail(null);
      setReply('');
      return;
    }
    void loadDetail(detailId);
  }, [detailId, loadDetail]);

  useEffect(() => {
    if (!can('ticket.handle')) return;
    let alive = true;
    adminTicketsApi
      .assignees()
      .then((rows) => {
        if (alive) setAssignees(rows);
      })
      .catch(() => {
        /* 指派候选加载失败不影响列表；详情抽屉仍可认领自己 */
      });
    return () => {
      alive = false;
    };
  }, [can]);

  const refresh = async (id: string) => {
    await loadDetail(id);
    reload();
  };

  const sendReply = async (visibility: 'public' | 'internal') => {
    if (!detail) return;
    const text = reply.trim();
    if (!text) {
      toast.warning(visibility === 'internal' ? '请填写内部备注' : '请填写回复内容');
      return;
    }
    setBusy(true);
    try {
      await adminTicketsApi.reply(detail.id, text, visibility);
      setReply('');
      await refresh(detail.id);
      toast.success(
        visibility === 'internal'
          ? '内部备注已保存，仅后台可见'
          : '已回复，用户会在站内消息里收到通知',
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '回复失败');
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (to: TicketStatus) => {
    if (!detail) return;
    setBusy(true);
    try {
      await adminTicketsApi.update(detail.id, { status: to });
      await refresh(detail.id);
      toast.success(`已${transitionLabel(to)}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '状态更新失败');
    } finally {
      setBusy(false);
    }
  };

  const assignSelf = async () => {
    if (!detail || !me) return;
    setBusy(true);
    try {
      await adminTicketsApi.update(detail.id, { assigneeId: me.id });
      await refresh(detail.id);
      toast.success('已认领该工单');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '指派失败');
    } finally {
      setBusy(false);
    }
  };

  const unassign = async () => {
    if (!detail) return;
    setBusy(true);
    try {
      // 显式传 null：与「不改指派」区分开，后端靠 undefined / null 区分语义
      await adminTicketsApi.update(detail.id, { assigneeId: null });
      await refresh(detail.id);
      toast.success('已取消指派');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '取消指派失败');
    } finally {
      setBusy(false);
    }
  };

  /** 列表行内认领：不打开抽屉，适合客服扫列表时快速接手 */
  const claimRow = async (id: string) => {
    if (!me) return;
    try {
      await adminTicketsApi.update(id, { assigneeId: me.id });
      toast.success('已认领该工单');
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '认领失败');
    }
  };

  const assignTo = async (assigneeId: string) => {
    if (!detail) return;
    setBusy(true);
    try {
      await adminTicketsApi.update(detail.id, { assigneeId });
      await refresh(detail.id);
      toast.success('已指派处理人');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '指派失败');
    } finally {
      setBusy(false);
    }
  };

  const transferTicket = async (assigneeId: string, note: string) => {
    if (!detail) return;
    setBusy(true);
    try {
      await adminTicketsApi.transfer(detail.id, assigneeId, note);
      setTransferOpen(false);
      await refresh(detail.id);
      toast.success('已转交；接收人可在工作台看到该工单');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '转交失败');
    } finally {
      setBusy(false);
    }
  };

  const changePriority = async (priority: string) => {
    if (!detail) return;
    setBusy(true);
    try {
      await adminTicketsApi.update(detail.id, { priority });
      await refresh(detail.id);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '优先级更新失败');
    } finally {
      setBusy(false);
    }
  };

  /**
   * 删除工单（仅 closed）。
   *
   * 删除后列表少一条、详情必须关掉：留在抽屉里展示一张已经不存在的工单，
   * 下一步任何动作都会得到 404。
   */
  const removeTicket = async () => {
    if (!detail) return;
    setBusy(true);
    try {
      await adminTicketsApi.remove(detail.id);
      setDeleteOpen(false);
      setDetailId(null);
      toast.success('工单已删除');
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '删除失败');
    } finally {
      setBusy(false);
    }
  };

  const replyDirty = detailId !== null && Boolean(reply.trim());
  useUnsavedGuard(replyDirty);
  const requestCloseDetail = useDiscardConfirm(replyDirty, () => setDetailId(null));

  const listIds = items.map((item) => item.id);
  const listIndex = detailId ? listIds.indexOf(detailId) : -1;
  const openAdjacent = (offset: number) => {
    const next = listIds[listIndex + offset];
    if (next) setDetailId(next);
  };

  return {
    detailId,
    setDetailId,
    detail,
    detailLoading,
    detailError,
    reply,
    setReply,
    busy,
    assignees,
    transferOpen,
    setTransferOpen,
    deleteOpen,
    setDeleteOpen,
    replyDirty,
    requestCloseDetail,
    hasPrev: listIndex > 0,
    hasNext: listIndex >= 0 && listIndex < listIds.length - 1,
    openAdjacent,
    loadDetail,
    sendReply,
    changeStatus,
    assignSelf,
    unassign,
    claimRow,
    assignTo,
    transferTicket,
    changePriority,
    removeTicket,
  };
}
