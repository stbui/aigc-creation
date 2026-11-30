import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminTicketsApi } from './api';
import type { AppliedFilter } from './components';
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TICKET_STATUSES,
  TYPE_LABELS,
} from './constants';
import { useAdminList, useAdminUrlFilterSync } from './hooks';
import type {
  AdminTicketListResult,
  TicketFilterDraft,
  TicketPriority,
  TicketStatus,
  TicketType,
} from './types';
import { dateChipLabel } from './utils';

/** 重置后的空筛选：下拉 `undefined`、文本 / 日期空串，与地址栏初值同形。 */
const EMPTY_DRAFT: TicketFilterDraft = {
  status: undefined,
  type: undefined,
  priority: undefined,
  assigneeId: undefined,
  userEmail: '',
  from: '',
  to: '',
};

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

/** 非法状态值不进筛选：告警链接被手工改坏时整页不应 400。 */
function readStatus(params: URLSearchParams): string | undefined {
  const value = params.get('status') ?? undefined;
  return value && TICKET_STATUSES.includes(value as TicketStatus) ? value : undefined;
}

function readOption(
  params: URLSearchParams,
  key: string,
  labels: Record<string, unknown>,
): string | undefined {
  const value = params.get(key) ?? undefined;
  return value && Object.prototype.hasOwnProperty.call(labels, value) ? value : undefined;
}

/** 地址栏 → 筛选初值，在首次渲染同步完成，避免先按空条件查一次。 */
function readDraft(params: URLSearchParams): TicketFilterDraft {
  return {
    status: readStatus(params),
    type: readOption(params, 'type', TYPE_LABELS),
    priority: readOption(params, 'priority', PRIORITY_LABELS),
    assigneeId: params.get('assigneeId') ?? undefined,
    userEmail: params.get('userEmail') ?? '',
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
  };
}

/**
 * 工单列表取数（scheme 名 `useList`）：筛选、URL 同步与条件芯片。
 *
 * 草稿（`draft` / `keyword`）与已生效查询（`params`）分开：下拉和输入框的
 * 改动只在「查询」或回车时提交，避免每键一次请求。URL 只同步已生效条件，
 * 刷新、深链与浏览器前进后退都能恢复。
 */
export function useList() {
  const [searchParams] = useSearchParams();
  const initial = readDraft(searchParams);
  const initialKeyword = searchParams.get('q') ?? '';

  const [draft, setDraft] = useState<TicketFilterDraft>(initial);
  const [keyword, setKeyword] = useState(initialKeyword);
  const appliedUrlStatus = useRef(readStatus(searchParams));

  const fetcher = useCallback(
    (raw: Record<string, unknown>) =>
      adminTicketsApi.list({
        status: stringValue(raw.status),
        type: stringValue(raw.type),
        priority: stringValue(raw.priority),
        assigneeId: stringValue(raw.assigneeId),
        userEmail: stringValue(raw.userEmail),
        from: stringValue(raw.from),
        to: stringValue(raw.to),
        q: stringValue(raw.q),
        limit: (raw.pageSize as number) || 20,
        offset: (((raw.page as number) || 1) - 1) * ((raw.pageSize as number) || 20),
      }),
    [],
  );

  const { data, loading, error, params, setQuery, setPage, reload } =
    useAdminList<AdminTicketListResult>(fetcher, {
      ...(initial.status ? { status: initial.status } : {}),
      ...(initial.type ? { type: initial.type } : {}),
      ...(initial.priority ? { priority: initial.priority } : {}),
      ...(initial.assigneeId ? { assigneeId: initial.assigneeId } : {}),
      ...(initial.userEmail ? { userEmail: initial.userEmail } : {}),
      ...(initial.from ? { from: initial.from } : {}),
      ...(initial.to ? { to: initial.to } : {}),
      ...(initialKeyword ? { q: initialKeyword } : {}),
    });

  /* 告警中心链接 `?status=open`：已在本页时也要把筛选同步过去 */
  useEffect(() => {
    const next = readStatus(searchParams);
    if (next === appliedUrlStatus.current) return;
    appliedUrlStatus.current = next;
    // 浏览器后退到无 status 的地址时也要清掉筛选，否则列表与地址栏不一致
    setDraft((prev) => ({ ...prev, status: next }));
    setQuery({ status: next });
  }, [searchParams, setQuery]);

  useAdminUrlFilterSync({
    status: stringValue(params.status),
    type: stringValue(params.type),
    priority: stringValue(params.priority),
    assigneeId: stringValue(params.assigneeId),
    userEmail: stringValue(params.userEmail),
    from: stringValue(params.from),
    to: stringValue(params.to),
    q: stringValue(params.q),
  });

  const patchDraft = useCallback((patch: Partial<TicketFilterDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  }, []);

  const applyFilters = () => {
    appliedUrlStatus.current = draft.status;
    setQuery({
      status: draft.status,
      type: draft.type,
      priority: draft.priority,
      assigneeId: draft.assigneeId,
      userEmail: draft.userEmail.trim() || undefined,
      from: draft.from || undefined,
      to: draft.to || undefined,
      q: keyword.trim() || undefined,
    });
  };

  const resetFilters = () => {
    appliedUrlStatus.current = undefined;
    setKeyword('');
    setDraft(EMPTY_DRAFT);
    setQuery({
      status: undefined,
      type: undefined,
      priority: undefined,
      assigneeId: undefined,
      userEmail: undefined,
      from: undefined,
      to: undefined,
      q: undefined,
    });
  };

  /** 应用保存视图：草稿与已生效查询一次性覆盖，避免两次 setState 读到旧值。 */
  const applyView = (filters: {
    status?: string;
    type?: string;
    priority?: string;
    assigneeId?: string;
    userEmail?: string;
    from?: string;
    to?: string;
    q?: string;
  }) => {
    appliedUrlStatus.current = filters.status;
    setKeyword(filters.q ?? '');
    setDraft({
      status: filters.status,
      type: filters.type,
      priority: filters.priority,
      assigneeId: filters.assigneeId,
      userEmail: filters.userEmail ?? '',
      from: filters.from ?? '',
      to: filters.to ?? '',
    });
    setQuery({
      status: filters.status,
      type: filters.type,
      priority: filters.priority,
      assigneeId: filters.assigneeId,
      userEmail: filters.userEmail,
      from: filters.from,
      to: filters.to,
      q: filters.q,
    });
  };

  const appliedStatus = stringValue(params.status);
  const appliedType = stringValue(params.type);
  const appliedPriority = stringValue(params.priority);
  const appliedAssignee = stringValue(params.assigneeId);
  const appliedUserEmail = stringValue(params.userEmail) ?? '';
  const appliedFrom = stringValue(params.from) ?? '';
  const appliedTo = stringValue(params.to) ?? '';
  const appliedQ = stringValue(params.q) ?? '';

  /* 逐条撤销：撤一个条件只清一个键，别把其它条件一起清了 */
  const clearStatus = () => {
    appliedUrlStatus.current = undefined;
    patchDraft({ status: undefined });
    setQuery({ status: undefined });
  };
  const clearType = () => {
    patchDraft({ type: undefined });
    setQuery({ type: undefined });
  };
  const clearPriority = () => {
    patchDraft({ priority: undefined });
    setQuery({ priority: undefined });
  };
  const clearAssignee = () => {
    patchDraft({ assigneeId: undefined });
    setQuery({ assigneeId: undefined });
  };
  const clearUserEmail = () => {
    patchDraft({ userEmail: '' });
    setQuery({ userEmail: undefined });
  };
  const clearDateRange = () => {
    patchDraft({ from: '', to: '' });
    setQuery({ from: undefined, to: undefined });
  };
  const clearKeyword = () => {
    setKeyword('');
    setQuery({ q: undefined });
  };

  const dateChip = dateChipLabel(appliedFrom, appliedTo);
  const chipCandidates: Array<AppliedFilter | null> = [
    appliedStatus
      ? {
          key: 'status',
          label: `状态：${STATUS_LABELS[appliedStatus as TicketStatus] ?? appliedStatus}`,
          onClear: clearStatus,
        }
      : null,
    appliedType
      ? {
          key: 'type',
          label: `类型：${TYPE_LABELS[appliedType as TicketType] ?? appliedType}`,
          onClear: clearType,
        }
      : null,
    appliedPriority
      ? {
          key: 'priority',
          label: `优先级：${PRIORITY_LABELS[appliedPriority as TicketPriority] ?? appliedPriority}`,
          onClear: clearPriority,
        }
      : null,
    appliedAssignee
      ? {
          key: 'assigneeId',
          label: appliedAssignee === 'unassigned' ? '归属：仅未指派' : `处理人：${appliedAssignee}`,
          onClear: clearAssignee,
        }
      : null,
    appliedUserEmail
      ? {
          key: 'userEmail',
          label: `用户邮箱：${appliedUserEmail}`,
          onClear: clearUserEmail,
        }
      : null,
    dateChip ? { key: 'date', label: dateChip, onClear: clearDateRange } : null,
    appliedQ ? { key: 'q', label: `关键词：${appliedQ}`, onClear: clearKeyword } : null,
  ];
  const appliedChips = chipCandidates.filter((item): item is AppliedFilter => item !== null);

  const appliedFilters = {
    status: appliedStatus,
    type: appliedType,
    priority: appliedPriority,
    assigneeId: appliedAssignee,
    userEmail: appliedUserEmail || undefined,
    from: appliedFrom || undefined,
    to: appliedTo || undefined,
    q: appliedQ || undefined,
  };
  const draftFilters = {
    status: draft.status,
    type: draft.type,
    priority: draft.priority,
    assigneeId: draft.assigneeId,
    userEmail: draft.userEmail.trim() || undefined,
    from: draft.from || undefined,
    to: draft.to || undefined,
    q: keyword.trim() || undefined,
  };

  return {
    draft,
    patchDraft,
    keyword,
    setKeyword,
    data,
    loading,
    error,
    params,
    setQuery,
    setPage,
    reload,
    appliedFilters,
    draftFilters,
    appliedChips,
    hasFilter: appliedChips.length > 0,
    applyFilters,
    applyView,
    resetFilters,
  };
}
