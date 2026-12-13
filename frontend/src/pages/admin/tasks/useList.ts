import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AppliedFilter, SelectFieldOption } from './components';
import { getList } from './api';
import { STATUS_OPTIONS, TASKS_QUERY_KEY, type TaskListParams } from './constants';
import { queryErrorMessage, taskCapabilityLabel } from './utils';
import { useAdminUrlFilterSync } from './hooks';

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

function toListParams(raw: Record<string, unknown>): TaskListParams {
  return {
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
  };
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
  const appliedUrlOwner = useRef(initialOwner);
  const onQueryChangeRef = useRef(onQueryChange);
  onQueryChangeRef.current = onQueryChange;

  const notifyQueryChange = useCallback(() => {
    onQueryChangeRef.current?.();
  }, []);

  const [params, setParams] = useState<Record<string, unknown>>({
    page: 1,
    pageSize: 20,
    sort: 'createdAt:desc',
    ...(initialStatus ? { status: initialStatus } : {}),
    ...(initialCapability ? { capability: initialCapability } : {}),
    ...(initialOwner ? { email: initialOwner } : {}),
    ...(initialProject ? { projectId: initialProject } : {}),
    ...(initialErrorCode ? { errorCode: initialErrorCode } : {}),
    ...(initialFrom ? { from: initialFrom } : {}),
    ...(initialTo ? { to: initialTo } : {}),
  });

  /** 更新查询参数。筛选变更必须重置页码，否则停在越界页码显示空表。 */
  const setQuery = useCallback((patch: Record<string, unknown>, resetPage = true) => {
    setParams((p) => ({ ...p, ...patch, ...(resetPage ? { page: 1 } : {}) }));
  }, []);

  const setPage = useCallback((page: number, pageSize?: number) => {
    setParams((p) => ({ ...p, page, ...(pageSize ? { pageSize } : {}) }));
  }, []);

  /*
   * 已生效查询即缓存键：草稿输入不进 key，每种筛选 / 页码各留一份结果；
   * `keepPreviousData` 让新条件加载期间仍显示上一份数据，表格不整块闪空。
   */
  const queryClient = useQueryClient();
  const {
    data: result,
    isFetching,
    error: queryError,
  } = useQuery({
    queryKey: [TASKS_QUERY_KEY, 'list', params],
    queryFn: () => getList(toListParams(params)),
    placeholderData: keepPreviousData,
  });

  const data = result ?? null;
  const loading = isFetching;
  const error = queryErrorMessage(queryError, '列表加载失败，请稍后刷新');

  /** 写操作后失效本域全部取数：列表、详情与详情内的模型调用 / 生成账单。 */
  const reload = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: [TASKS_QUERY_KEY] });
  }, [queryClient]);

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

  /* 列表「用户邮箱」列点击按邮箱筛选：同页只改 URL，也要同步到查询条件。 */
  useEffect(() => {
    const next = searchParams.get('email') ?? '';
    if (next === appliedUrlOwner.current) return;
    appliedUrlOwner.current = next;
    setOwner(next);
    notifyQueryChange();
    setQuery({ email: next || undefined });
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
          label: `生成类型：${taskCapabilityLabel(appliedCapability)}`,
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
  const appliedChips = appliedChipCandidates.filter((item): item is AppliedFilter => item !== null);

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
    resetFilters,
  };
}
