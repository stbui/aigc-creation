import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { AppliedFilter, SelectFieldOption } from './components';
import { adminTasksApi } from './api';
import { STATUS_OPTIONS } from './constants';
import { useAdminList, useAdminUrlFilterSync, useToast } from './hooks';
import type { AdminTaskListResult } from './types';

const STATUS_VALUES = new Set(STATUS_OPTIONS.map((option) => option.value));

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

function numberValue(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function readStatus(params: URLSearchParams): string | undefined {
  const value = params.get('status') ?? undefined;
  return value && STATUS_VALUES.has(value) ? value : undefined;
}

interface UseListOptions {
  /** 已生效查询变化时通知页面清理跨页选择。 */
  onQueryChange?: () => void;
}

/**
 * 任务列表取数（scheme 名 `useList`）：筛选、URL 同步与分面选项。
 *
 * 输入草稿与已生效查询分离：下拉和输入框改动不会立即发请求，只有「查询」
 * 或回车才提交。URL 只同步已生效条件，刷新、深链和浏览器前进后退都能恢复。
 */
export function useList({ onQueryChange }: UseListOptions = {}) {
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const initialStatus = readStatus(searchParams);
  const initialCapability = searchParams.get('capability') ?? undefined;
  const initialOwner = searchParams.get('email') ?? '';
  const initialProject = searchParams.get('projectId') ?? '';
  const initialErrorCode = searchParams.get('errorCode') ?? '';
  const initialFrom = searchParams.get('from') ?? '';
  const initialTo = searchParams.get('to') ?? '';

  const [status, setStatus] = useState<string | undefined>(initialStatus);
  const [capability, setCapability] = useState<string | undefined>(initialCapability);
  const [owner, setOwner] = useState(initialOwner);
  const [project, setProject] = useState(initialProject);
  const [errorCode, setErrorCode] = useState(initialErrorCode);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const appliedUrlStatus = useRef<string | undefined>(initialStatus);
  const appliedUrlProject = useRef(initialProject);
  const onQueryChangeRef = useRef(onQueryChange);
  onQueryChangeRef.current = onQueryChange;

  const notifyQueryChange = useCallback(() => {
    onQueryChangeRef.current?.();
  }, []);

  const fetcher = useCallback((raw: Record<string, unknown>) => {
    return adminTasksApi.list({
      page: numberValue(raw.page, 1),
      pageSize: numberValue(raw.pageSize, 20),
      status: stringValue(raw.status),
      capability: stringValue(raw.capability),
      email: stringValue(raw.email),
      projectId: stringValue(raw.projectId),
      errorCode: stringValue(raw.errorCode),
      from: stringValue(raw.from),
      to: stringValue(raw.to),
      sort: stringValue(raw.sort),
    });
  }, []);

  const { data, loading, error, params, setQuery, setPage, reload } =
    useAdminList<AdminTaskListResult>(fetcher, {
      sort: 'createdAt:desc',
      ...(initialStatus ? { status: initialStatus } : {}),
      ...(initialCapability ? { capability: initialCapability } : {}),
      ...(initialOwner ? { email: initialOwner } : {}),
      ...(initialProject ? { projectId: initialProject } : {}),
      ...(initialErrorCode ? { errorCode: initialErrorCode } : {}),
      ...(initialFrom ? { from: initialFrom } : {}),
      ...(initialTo ? { to: initialTo } : {}),
    });

  /* 告警中心链接只改 URL 时，已在本页也要把筛选同步过去。 */
  useEffect(() => {
    const next = readStatus(searchParams);
    if (next === appliedUrlStatus.current) return;
    appliedUrlStatus.current = next;
    setStatus(next);
    notifyQueryChange();
    setQuery({ status: next });
  }, [searchParams, setQuery, notifyQueryChange]);

  /* 任务详情里的项目入口与列表同页：URL 变了要同步筛选。 */
  useEffect(() => {
    const next = searchParams.get('projectId') ?? '';
    if (next === appliedUrlProject.current) return;
    appliedUrlProject.current = next;
    setProject(next);
    notifyQueryChange();
    setQuery({ projectId: next || undefined });
  }, [searchParams, setQuery, notifyQueryChange]);

  useAdminUrlFilterSync({
    status: stringValue(params.status),
    capability: stringValue(params.capability),
    email: stringValue(params.email),
    projectId: stringValue(params.projectId),
    errorCode: stringValue(params.errorCode),
    from: stringValue(params.from),
    to: stringValue(params.to),
  });

  const capOptions = useMemo<SelectFieldOption[]>(
    () =>
      (data?.capabilities ?? []).map((item) => ({
        value: item.capability,
        label: `${item.capability}（${item.count}）`,
      })),
    [data],
  );

  const appliedStatus = stringValue(params.status);
  const appliedCapability = stringValue(params.capability);
  const appliedOwner = stringValue(params.email) ?? '';
  const appliedProject = stringValue(params.projectId) ?? '';
  const appliedErrorCode = stringValue(params.errorCode) ?? '';
  const appliedFrom = stringValue(params.from) ?? '';
  const appliedTo = stringValue(params.to) ?? '';
  const sort = stringValue(params.sort) ?? 'createdAt:desc';

  /** 空态与结果卡按已生效查询判断，输入框里尚未提交的草稿不算。 */
  const hasFilter = Boolean(
    appliedStatus ||
      appliedCapability ||
      appliedOwner ||
      appliedProject ||
      appliedErrorCode ||
      appliedFrom ||
      appliedTo,
  );

  const setRange = (range: { from: string; to: string }) => {
    setFrom(range.from);
    setTo(range.to);
  };

  const applyFilters = () => {
    const nextProject = project.trim();
    appliedUrlStatus.current = status;
    appliedUrlProject.current = nextProject;
    notifyQueryChange();
    setQuery({
      status,
      capability,
      email: owner.trim() || undefined,
      projectId: nextProject || undefined,
      errorCode: errorCode.trim() || undefined,
      // DateRangeField 传 `YYYY-MM-DD`，后端 parseDate 与全站日期筛选同口径。
      from: from || undefined,
      to: to || undefined,
    });
  };

  const resetFilters = () => {
    appliedUrlStatus.current = undefined;
    appliedUrlProject.current = '';
    setStatus(undefined);
    setCapability(undefined);
    setOwner('');
    setProject('');
    setErrorCode('');
    setFrom('');
    setTo('');
    notifyQueryChange();
    setQuery({
      status: undefined,
      capability: undefined,
      email: undefined,
      projectId: undefined,
      errorCode: undefined,
      from: undefined,
      to: undefined,
    });
  };

  /** 应用保存视图：草稿与已生效查询一次性覆盖，避免两次 setState 读到旧值。 */
  const applyView = (next: {
    status?: string;
    capability?: string;
    email?: string;
    projectId?: string;
    errorCode?: string;
    from?: string;
    to?: string;
  }) => {
    appliedUrlStatus.current = next.status;
    appliedUrlProject.current = next.projectId ?? '';
    setStatus(next.status);
    setCapability(next.capability);
    setOwner(next.email ?? '');
    setProject(next.projectId ?? '');
    setErrorCode(next.errorCode ?? '');
    setFrom(next.from ?? '');
    setTo(next.to ?? '');
    notifyQueryChange();
    setQuery({
      status: next.status,
      capability: next.capability,
      email: next.email,
      projectId: next.projectId,
      errorCode: next.errorCode,
      from: next.from,
      to: next.to,
    });
  };

  const clearStatus = () => {
    appliedUrlStatus.current = undefined;
    setStatus(undefined);
    notifyQueryChange();
    setQuery({ status: undefined });
  };
  const clearCapability = () => {
    setCapability(undefined);
    notifyQueryChange();
    setQuery({ capability: undefined });
  };
  const clearOwner = () => {
    setOwner('');
    notifyQueryChange();
    setQuery({ email: undefined });
  };
  const clearProject = () => {
    appliedUrlProject.current = '';
    setProject('');
    notifyQueryChange();
    setQuery({ projectId: undefined });
  };
  const clearErrorCode = () => {
    setErrorCode('');
    notifyQueryChange();
    setQuery({ errorCode: undefined });
  };
  const clearFrom = () => {
    setFrom('');
    notifyQueryChange();
    setQuery({ from: undefined });
  };
  const clearTo = () => {
    setTo('');
    notifyQueryChange();
    setQuery({ to: undefined });
  };

  const appliedChipCandidates: Array<AppliedFilter | null> = [
    appliedStatus
      ? {
          key: 'status',
          label: `状态：${STATUS_OPTIONS.find((option) => option.value === appliedStatus)?.label ?? appliedStatus}`,
          onClear: clearStatus,
        }
      : null,
    appliedCapability
      ? {
          key: 'capability',
          label: `能力：${appliedCapability}`,
          onClear: clearCapability,
        }
      : null,
    appliedOwner
      ? {
          key: 'email',
          label: `用户邮箱：${appliedOwner}`,
          onClear: clearOwner,
        }
      : null,
    appliedProject
      ? {
          key: 'projectId',
          label: `项目 ID：${appliedProject}`,
          onClear: clearProject,
        }
      : null,
    appliedErrorCode
      ? {
          key: 'errorCode',
          label: `错误码：${appliedErrorCode}`,
          onClear: clearErrorCode,
        }
      : null,
    appliedFrom
      ? {
          key: 'from',
          label: `开始：${appliedFrom}`,
          onClear: clearFrom,
        }
      : null,
    appliedTo
      ? {
          key: 'to',
          label: `结束：${appliedTo}`,
          onClear: clearTo,
        }
      : null,
  ];
  const appliedChips = appliedChipCandidates.filter(
    (item): item is AppliedFilter => item !== null,
  );

  const appliedFilters = {
    status: appliedStatus,
    capability: appliedCapability,
    email: appliedOwner || undefined,
    projectId: appliedProject || undefined,
    errorCode: appliedErrorCode || undefined,
    from: appliedFrom || undefined,
    to: appliedTo || undefined,
  };
  const draftFilters = {
    status,
    capability,
    email: owner.trim() || undefined,
    projectId: project.trim() || undefined,
    errorCode: errorCode.trim() || undefined,
    from: from || undefined,
    to: to || undefined,
  };

  return {
    status,
    setStatus,
    capability,
    setCapability,
    owner,
    setOwner,
    project,
    setProject,
    errorCode,
    setErrorCode,
    from,
    to,
    setRange,
    capOptions,
    appliedFilters,
    draftFilters,
    appliedChips,
    hasFilter,
    data,
    loading,
    error,
    params,
    sort,
    setQuery,
    setPage,
    reload,
    applyFilters,
    applyView,
    resetFilters,
  };
}
