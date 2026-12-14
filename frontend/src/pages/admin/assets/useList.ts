import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AppliedFilter, SelectFieldOption } from './components';
import { adminAssetsApi } from './api';
import {
  ASSETS_QUERY_KEY,
  BACKEND_LABEL,
  BACKEND_OPTIONS,
  GRID_PAGE_SIZE,
  TABLE_PAGE_SIZE,
} from './constants';
import { useAdminUrlFilterSync, useCapabilities } from './hooks';
import { queryErrorMessage } from './utils';

interface UseListOptions {
  /** 已生效查询变化时通知页面清理跨页选择。 */
  onQueryChange?: () => void;
}

function dayStart(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function dayEnd(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const date = new Date(`${value}T23:59:59.999`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

/**
 * 素材列表取数（scheme 名 `useList`）：筛选、URL 同步、取数与条件芯片。
 *
 * 输入草稿与已生效查询分离：下拉和输入框改动不会立即发请求，只有「查询」
 * 或回车才提交。URL 只同步已生效条件，刷新、深链和浏览器前进后退都能恢复。
 * 顶栏搜索带 `?q=` 跳过来时单独套用关键词（ref 防止覆盖页内手动筛选）。
 */
export function useList({ onQueryChange }: UseListOptions = {}) {
  const [searchParams] = useSearchParams();
  const { data: capabilitiesData } = useCapabilities();

  const initialKeyword = searchParams.get('q') ?? '';
  const rawKind = searchParams.get('kind');
  const initialKind = rawKind === 'original' || rawKind === 'generated' ? rawKind : undefined;
  const rawStatus = searchParams.get('status');
  const initialStatus = rawStatus === 'visible' || rawStatus === 'hidden' ? rawStatus : undefined;
  const rawBackend = searchParams.get('backend');
  const initialBackend =
    rawBackend && BACKEND_OPTIONS.some((option) => option.value === rawBackend)
      ? rawBackend
      : undefined;
  const initialCapability = searchParams.get('capability') ?? undefined;
  const initialEmail = searchParams.get('email') ?? '';
  const initialFrom = searchParams.get('from') ?? '';
  const initialTo = searchParams.get('to') ?? '';
  const initialView: 'grid' | 'table' = searchParams.get('view') === 'table' ? 'table' : 'grid';

  const [keyword, setKeyword] = useState(initialKeyword);
  const [kind, setKind] = useState<string | undefined>(initialKind);
  const [status, setStatus] = useState<string | undefined>(initialStatus);
  const [backend, setBackend] = useState<string | undefined>(initialBackend);
  const [capability, setCapability] = useState<string | undefined>(initialCapability);
  const [email, setEmail] = useState(initialEmail);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  /** B-25: 缩略图网格与表格视图切换。网格适合看图，表格适合查属性 */
  const [view, setView] = useState<'grid' | 'table'>(initialView);

  const appliedQ = useRef(initialKeyword);
  const onQueryChangeRef = useRef(onQueryChange);
  onQueryChangeRef.current = onQueryChange;
  const notifyQueryChange = useCallback(() => {
    onQueryChangeRef.current?.();
  }, []);

  const [params, setParams] = useState<Record<string, unknown>>({
    page: 1,
    pageSize: initialView === 'grid' ? GRID_PAGE_SIZE : TABLE_PAGE_SIZE,
    ...(initialKeyword ? { keyword: initialKeyword } : {}),
    ...(initialKind ? { kind: initialKind } : {}),
    ...(initialStatus ? { status: initialStatus } : {}),
    ...(initialBackend ? { backend: initialBackend } : {}),
    ...(initialCapability ? { capability: initialCapability } : {}),
    ...(initialEmail ? { email: initialEmail } : {}),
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

  const queryClient = useQueryClient();
  const {
    data,
    isFetching: loading,
    error: queryError,
  } = useQuery({
    queryKey: [ASSETS_QUERY_KEY, 'list', params],
    queryFn: () =>
      adminAssetsApi.list({
        page: params.page as number,
        pageSize: params.pageSize as number,
        keyword: params.keyword as string | undefined,
        kind: params.kind as string | undefined,
        status: params.status as string | undefined,
        backend: params.backend as string | undefined,
        capability: params.capability as string | undefined,
        email: params.email as string | undefined,
        from: dayStart(params.from as string | undefined),
        to: dayEnd(params.to as string | undefined),
      }),
    placeholderData: keepPreviousData,
  });

  /** 删除 / 上下架 / 补传缩略图后失效本域：列表立即重取。 */
  const reload = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: [ASSETS_QUERY_KEY] });
  }, [queryClient]);

  const error = queryErrorMessage(queryError, '列表加载失败，请稍后刷新');

  /**
   * 浏览器前进/后退时，URL 是新的事实源；回读所有筛选并同步草稿。
   *
   * 自己写回的地址栏也会触发本 effect：提交筛选后 URL 还没写回时，回读会看到
   * 上一份旧 URL，把刚提交的条件当成「地址栏里没有」清掉。用「已处理过的 URL」
   * 挡住这次回声，只对真正来自浏览器的变化回读。
   */
  const handledUrlRef = useRef<string | null>(null);
  useEffect(() => {
    const currentUrl = searchParams.toString();
    if (handledUrlRef.current === currentUrl) return;
    handledUrlRef.current = currentUrl;
    const next = {
      keyword: searchParams.get('q') || undefined,
      kind: searchParams.get('kind') || undefined,
      status: searchParams.get('status') || undefined,
      backend: searchParams.get('backend') || undefined,
      capability: searchParams.get('capability') || undefined,
      email: searchParams.get('email') || undefined,
      from: searchParams.get('from') || undefined,
      to: searchParams.get('to') || undefined,
    };
    const changed = Object.entries(next).some(
      ([key, value]) => (params as Record<string, unknown>)[key] !== value,
    );
    if (!changed) return;
    appliedQ.current = next.keyword ?? '';
    setKeyword(next.keyword ?? '');
    setKind(next.kind);
    setStatus(next.status);
    setBackend(next.backend);
    setCapability(next.capability);
    setEmail(next.email ?? '');
    setFrom(next.from ?? '');
    setTo(next.to ?? '');
    setQuery(next);
  }, [params, searchParams, setQuery]);

  useAdminUrlFilterSync({
    q: params.keyword as string | undefined,
    kind: params.kind as string | undefined,
    status: params.status as string | undefined,
    backend: params.backend as string | undefined,
    capability: params.capability as string | undefined,
    email: params.email as string | undefined,
    from: params.from as string | undefined,
    to: params.to as string | undefined,
    view,
  });

  const capabilityOptions = useMemo<SelectFieldOption[]>(
    () =>
      (capabilitiesData?.items ?? []).map((item) => ({
        value: item.id,
        label: item.name,
      })),
    [capabilitiesData],
  );

  const appliedKeyword = (params.keyword as string | undefined) ?? '';
  const appliedKind = params.kind as string | undefined;
  const appliedStatus = params.status as string | undefined;
  const appliedBackend = params.backend as string | undefined;
  const appliedCapability = params.capability as string | undefined;
  const appliedEmail = params.email as string | undefined;
  const appliedFrom = params.from as string | undefined;
  const appliedTo = params.to as string | undefined;
  const appliedChips = [
    appliedKeyword
      ? {
          key: 'keyword',
          label: `关键词「${appliedKeyword}」`,
          onClear: () => {
            appliedQ.current = '';
            setKeyword('');
            setQuery({ keyword: undefined });
          },
        }
      : null,
    appliedKind
      ? {
          key: 'kind',
          label: appliedKind === 'original' ? '原始素材' : '生成图片',
          onClear: () => {
            setKind(undefined);
            setQuery({ kind: undefined });
          },
        }
      : null,
    appliedStatus
      ? {
          key: 'status',
          label: appliedStatus === 'visible' ? '已上架' : '已下架',
          onClear: () => {
            setStatus(undefined);
            setQuery({ status: undefined });
          },
        }
      : null,
    appliedBackend
      ? {
          key: 'backend',
          label: BACKEND_LABEL[appliedBackend] ?? appliedBackend,
          onClear: () => {
            setBackend(undefined);
            setQuery({ backend: undefined });
          },
        }
      : null,
    appliedCapability
      ? {
          key: 'capability',
          label: `生成类型：${capabilityOptions.find((option) => option.value === appliedCapability)?.label ?? appliedCapability}`,
          onClear: () => {
            setCapability(undefined);
            setQuery({ capability: undefined });
          },
        }
      : null,
    appliedEmail
      ? {
          key: 'email',
          label: `用户邮箱：${appliedEmail}`,
          onClear: () => {
            setEmail('');
            setQuery({ email: undefined });
          },
        }
      : null,
    appliedFrom
      ? {
          key: 'from',
          label: `开始：${appliedFrom}`,
          onClear: () => {
            setFrom('');
            setQuery({ from: undefined });
          },
        }
      : null,
    appliedTo
      ? {
          key: 'to',
          label: `结束：${appliedTo}`,
          onClear: () => {
            setTo('');
            setQuery({ to: undefined });
          },
        }
      : null,
  ].filter(Boolean) as AppliedFilter[];

  const setRange = useCallback((range: { from: string; to: string }) => {
    setFrom(range.from);
    setTo(range.to);
  }, []);

  const applyFilters = useCallback(() => {
    appliedQ.current = keyword.trim();
    notifyQueryChange();
    setQuery({
      keyword: keyword.trim() || undefined,
      kind,
      status,
      backend,
      capability,
      email: email.trim() || undefined,
      from: from || undefined,
      to: to || undefined,
    });
  }, [backend, capability, email, from, keyword, kind, notifyQueryChange, setQuery, status, to]);

  const resetFilters = useCallback(() => {
    appliedQ.current = '';
    setKeyword('');
    setKind(undefined);
    setStatus(undefined);
    setBackend(undefined);
    setCapability(undefined);
    setEmail('');
    setFrom('');
    setTo('');
    notifyQueryChange();
    setQuery({
      keyword: undefined,
      kind: undefined,
      status: undefined,
      backend: undefined,
      capability: undefined,
      email: undefined,
      from: undefined,
      to: undefined,
    });
  }, [notifyQueryChange, setQuery]);

  /**
   * 切视图同时改页码与页大小：网格适合扫图一页 60 张，表格适合查属性一页
   * 20 行；页码回 1，否则从网格第 4 页切到表格可能直接落在越界页。
   */
  const changeView = useCallback(
    (next: 'grid' | 'table') => {
      setView(next);
      setQuery({
        page: 1,
        pageSize: next === 'grid' ? GRID_PAGE_SIZE : TABLE_PAGE_SIZE,
      });
    },
    [setQuery],
  );

  return {
    keyword,
    setKeyword,
    kind,
    setKind,
    status,
    setStatus,
    backend,
    setBackend,
    capability,
    setCapability,
    email,
    setEmail,
    from,
    to,
    setRange,
    view,
    capabilityOptions,
    appliedChips,
    data,
    loading,
    error,
    params,
    setQuery,
    setPage,
    reload,
    applyFilters,
    resetFilters,
    changeView,
  };
}
