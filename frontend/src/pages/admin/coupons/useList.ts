import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { AppliedFilter } from './components';
import { marketingApi } from './api';
import { TYPE_LABEL } from './constants';
import { useAdminList, useAdminUrlFilterSync } from './hooks';
import type { AdminCoupon, CouponType } from './types';

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

/** 关键词回显用去空白后的原串；类型 / 状态是枚举，直接透传。 */
export type CouponListValues = {
  keyword?: string;
  type?: CouponType;
  status?: 'on' | 'off';
};

/**
 * 优惠券列表的筛选、URL 同步与已生效条件回显。
 *
 * 服务端分页：改条件即发请求，与「先筛后翻」的账单页同构。输入草稿与已生效
 * 查询分离 —— 关键词输入框改动不立即发请求，只有「查询」或回车才提交；类型 /
 * 状态下拉改动即时提交（它们是离散枚举，没有「打一半」的中间态）。URL 只同步
 * 已生效条件，刷新、深链与浏览器前进后退都能恢复。
 */
export function useList() {
  const [searchParams] = useSearchParams();
  const initialKeyword = searchParams.get('keyword') ?? '';
  const rawType = searchParams.get('type');
  const initialType = (rawType && rawType in TYPE_LABEL ? rawType : undefined) as
    | CouponType
    | undefined;
  const rawStatus = searchParams.get('status');
  const initialStatus = (rawStatus === 'on' || rawStatus === 'off'
    ? rawStatus
    : undefined) as 'on' | 'off' | undefined;

  const [keyword, setKeyword] = useState(initialKeyword);
  const [type, setType] = useState<CouponType | undefined>(initialType);
  const [status, setStatus] = useState<'on' | 'off' | undefined>(initialStatus);

  const fetcher = useCallback(
    (raw: Record<string, unknown>) =>
      marketingApi.coupons({
        page: numberValue(raw.page, 1),
        pageSize: numberValue(raw.pageSize, 20),
        keyword: stringValue(raw.keyword),
        type: stringValue(raw.type),
        status: stringValue(raw.status),
      }),
    [],
  );

  const { data, loading, error, params, setQuery, setPage, reload } = useAdminList<{
    items: AdminCoupon[];
    total: number;
    page: number;
    pageSize: number;
  }>(fetcher, {
    ...(initialKeyword ? { keyword: initialKeyword } : {}),
    ...(initialType ? { type: initialType } : {}),
    ...(initialStatus ? { status: initialStatus } : {}),
  });

  // 只同步已生效的筛选，不同步分页 —— 分页是瞬时状态，不进 URL。
  useAdminUrlFilterSync({
    keyword: stringValue(params.keyword),
    type: stringValue(params.type),
    status: stringValue(params.status),
  });

  const applied: CouponListValues = {
    keyword: stringValue(params.keyword),
    type: stringValue(params.type) as CouponType | undefined,
    status: stringValue(params.status) as 'on' | 'off' | undefined,
  };

  const draft: CouponListValues = {
    keyword: keyword.trim() || undefined,
    type,
    status,
  };

  const queryOf = (values: CouponListValues) => ({
    keyword: values.keyword,
    type: values.type,
    status: values.status,
  });

  /** 提交关键词草稿；类型 / 状态下拉改动即时生效，各自同时改草稿与已生效查询。 */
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
    setKeyword('');
    setType(undefined);
    setStatus(undefined);
    setQuery({ keyword: undefined, type: undefined, status: undefined });
  };

  const clearKey = (key: keyof CouponListValues) => {
    if (key === 'keyword') setKeyword('');
    else if (key === 'type') setType(undefined);
    else if (key === 'status') setStatus(undefined);
    setQuery({ [key]: undefined });
  };

  const appliedKeyword = applied.keyword ?? '';
  const chipCandidates: Array<AppliedFilter | null> = [
    appliedKeyword
      ? { key: 'keyword', label: `关键词：${appliedKeyword}`, onClear: () => clearKey('keyword') }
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
  ];
  const appliedChips = chipCandidates.filter((item): item is AppliedFilter => item !== null);

  const rows = useMemo(() => data?.items ?? [], [data]);
  const hasFilter = Boolean(appliedKeyword || applied.type || applied.status);

  return {
    keyword,
    setKeyword,
    type,
    setStatus: changeStatus,
    setType: changeType,
    status,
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
