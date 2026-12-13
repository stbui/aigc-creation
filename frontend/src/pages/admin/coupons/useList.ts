import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AppliedFilter } from './components';
import { marketingApi } from './api';
import { COUPONS_QUERY_KEY, TYPE_LABEL } from './constants';
import { useAdminUrlFilterSync } from './hooks';
import type { CouponType } from './types';
import { queryErrorMessage } from './utils';

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

/** 券码 / 名称回显用去空白后的原串；类型 / 状态是枚举，直接透传。 */
export type CouponListValues = {
  code?: string;
  name?: string;
  type?: CouponType;
  status?: 'on' | 'off';
  from?: string;
  to?: string;
};

/**
 * 优惠券列表的筛选、URL 同步与已生效条件回显。
 *
 * 服务端分页：改条件即发请求，与「先筛后翻」的账单页同构。输入草稿与已生效
 * 查询分离 —— 券码和名称输入框改动不立即发请求，只有「查询」或回车才提交；类型 /
 * 状态下拉改动即时提交（它们是离散枚举，没有「打一半」的中间态）。URL 只同步
 * 已生效条件，刷新、深链与浏览器前进后退都能恢复。
 */
export function useList() {
  const [searchParams] = useSearchParams();
  const initialCode = searchParams.get('code') ?? '';
  const initialName = searchParams.get('name') ?? '';
  const rawType = searchParams.get('type');
  const initialType = (rawType && rawType in TYPE_LABEL ? rawType : undefined) as
    | CouponType
    | undefined;
  const rawStatus = searchParams.get('status');
  const initialStatus = (rawStatus === 'on' || rawStatus === 'off' ? rawStatus : undefined) as
    | 'on'
    | 'off'
    | undefined;
  const initialFrom = searchParams.get('from') ?? '';
  const initialTo = searchParams.get('to') ?? '';

  const [code, setCode] = useState(initialCode);
  const [name, setName] = useState(initialName);
  const [type, setType] = useState<CouponType | undefined>(initialType);
  const [status, setStatus] = useState<'on' | 'off' | undefined>(initialStatus);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);

  const [params, setParams] = useState<Record<string, unknown>>({
    page: 1,
    pageSize: 20,
    ...(initialCode ? { code: initialCode } : {}),
    ...(initialName ? { name: initialName } : {}),
    ...(initialType ? { type: initialType } : {}),
    ...(initialStatus ? { status: initialStatus } : {}),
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
    queryKey: [COUPONS_QUERY_KEY, 'list', params],
    queryFn: () =>
      marketingApi.coupons({
        page: numberValue(params.page, 1),
        pageSize: numberValue(params.pageSize, 20),
        code: stringValue(params.code),
        name: stringValue(params.name),
        type: stringValue(params.type),
        status: stringValue(params.status),
        from: stringValue(params.from),
        to: stringValue(params.to),
      }),
    placeholderData: keepPreviousData,
  });

  /** 新建 / 编辑 / 启停 / 删除后失效本域：列表立即重取。 */
  const reload = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: [COUPONS_QUERY_KEY] });
  }, [queryClient]);

  const error = queryErrorMessage(queryError, '列表加载失败，请稍后刷新');

  // 只同步已生效的筛选，不同步分页 —— 分页是瞬时状态，不进 URL。
  useAdminUrlFilterSync({
    code: stringValue(params.code),
    name: stringValue(params.name),
    type: stringValue(params.type),
    status: stringValue(params.status),
    from: stringValue(params.from),
    to: stringValue(params.to),
  });

  const applied: CouponListValues = {
    code: stringValue(params.code),
    name: stringValue(params.name),
    type: stringValue(params.type) as CouponType | undefined,
    status: stringValue(params.status) as 'on' | 'off' | undefined,
    from: stringValue(params.from),
    to: stringValue(params.to),
  };

  const draft: CouponListValues = {
    code: code.trim() || undefined,
    name: name.trim() || undefined,
    type,
    status,
    from,
    to,
  };

  const queryOf = (values: CouponListValues) => ({
    code: values.code,
    name: values.name,
    type: values.type,
    status: values.status,
    from: values.from,
    to: values.to,
  });

  /** 提交券码 / 名称草稿；类型 / 状态下拉改动即时生效，各自同时改草稿与已生效查询。 */
  const applyFilters = () => setQuery(queryOf(draft));
  // 下拉只发出合法枚举，这里做一次收窄把 string 落到 CouponListValues 的联合类型
  const changeType = (next: string | undefined) => {
    const value = next as CouponType | undefined;
    setType(value);
    setQuery({ type: value });
  };
  const changeStatus = (next: string | undefined) => {
    const value = next as 'on' | 'off' | undefined;
    setStatus(value);
    setQuery({ status: value });
  };

  const resetFilters = () => {
    setCode('');
    setName('');
    setType(undefined);
    setStatus(undefined);
    setFrom('');
    setTo('');
    setQuery({
      code: undefined,
      name: undefined,
      type: undefined,
      status: undefined,
      from: undefined,
      to: undefined,
    });
  };

  const clearKey = (key: keyof CouponListValues) => {
    if (key === 'code') setCode('');
    else if (key === 'name') setName('');
    else if (key === 'type') setType(undefined);
    else if (key === 'status') setStatus(undefined);
    else if (key === 'from') {
      setFrom('');
      setTo('');
    }
    setQuery({ [key]: undefined });
  };

  const appliedCode = applied.code ?? '';
  const appliedName = applied.name ?? '';
  const chipCandidates: Array<AppliedFilter | null> = [
    appliedCode
      ? { key: 'code', label: `券码：${appliedCode}`, onClear: () => clearKey('code') }
      : null,
    appliedName
      ? { key: 'name', label: `名称：${appliedName}`, onClear: () => clearKey('name') }
      : null,
    applied.type
      ? {
          key: 'type',
          label: `类型：${TYPE_LABEL[applied.type] ?? applied.type}`,
          onClear: () => clearKey('type'),
        }
      : null,
    applied.status
      ? {
          key: 'status',
          label: `状态：${applied.status === 'on' ? '启用' : '停用'}`,
          onClear: () => clearKey('status'),
        }
      : null,
    applied.from || applied.to
      ? {
          key: 'date',
          label: `有效期：${applied.from || '不限'} 至 ${applied.to || '不限'}`,
          onClear: () => clearKey('from'),
        }
      : null,
  ];
  const appliedChips = chipCandidates.filter((item): item is AppliedFilter => item !== null);

  const rows = useMemo(() => data?.items ?? [], [data]);
  const hasFilter = Boolean(
    appliedCode || appliedName || applied.type || applied.status || applied.from || applied.to,
  );

  return {
    code,
    setCode,
    name,
    setName,
    type,
    setStatus: changeStatus,
    setType: changeType,
    status,
    from,
    to,
    setFrom,
    setTo,
    appliedFilters: applied,
    draftFilters: draft,
    appliedChips,
    hasFilter,
    rows,
    loading,
    error,
    page: numberValue(params.page, 1),
    pageSize: numberValue(params.pageSize, 20),
    total: data?.total ?? 0,
    setQuery,
    setPage,
    reload,
    applyFilters,
    resetFilters,
  };
}

function numberValue(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
