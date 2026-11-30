import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminInvoicesApi } from './api';
import type { AppliedFilter } from './components';
import { STATUS_LABELS } from './constants';
import { useAdminList, useAdminUrlFilterSync } from './hooks';
import type { AdminInvoice, InvoiceStatus } from './types';

const INVOICE_STATUSES: InvoiceStatus[] = ['pending', 'issued', 'rejected', 'red_flushed'];

function readInitialStatus(params: URLSearchParams): InvoiceStatus | undefined {
  const value = params.get('status');
  return INVOICE_STATUSES.includes(value as InvoiceStatus) ? (value as InvoiceStatus) : undefined;
}

/**
 * 发票列表取数（scheme 名 `useList`）：筛选、URL 同步与条件芯片。
 *
 * 深链 / 刷新后保留筛选：财务之间传「待开具的这批」直接发地址。初始值同时喂给
 * `useAdminList`，首次请求即带筛选。草稿（`status` / `keyword`）与已生效查询
 * （`params`）分开：只在「查询」或回车时提交，避免每键一次请求。URL 只同步
 * 已生效条件，不同步分页。
 */
export function useList() {
  const [searchParams] = useSearchParams();
  const initialStatus = readInitialStatus(searchParams);
  const initialKeyword = searchParams.get('keyword') ?? '';

  const [status, setStatus] = useState<InvoiceStatus | undefined>(initialStatus);
  const [keyword, setKeyword] = useState(initialKeyword);

  const fetcher = useCallback(
    (params: Record<string, unknown>) =>
      adminInvoicesApi.list({
        status: params.status as InvoiceStatus | undefined,
        keyword: params.keyword as string | undefined,
        limit: params.pageSize as number,
        offset: ((params.page as number) - 1) * (params.pageSize as number),
      }),
    [],
  );

  const { data, loading, error, params, setQuery, setPage, reload } = useAdminList<{
    items: AdminInvoice[];
    total: number;
  }>(fetcher, {
    status: initialStatus,
    keyword: initialKeyword || undefined,
  });

  // 只同步已生效的筛选, 不同步分页
  useAdminUrlFilterSync({
    status: params.status as string | undefined,
    keyword: params.keyword as string | undefined,
  });

  const applyQuery = () => setQuery({ status, keyword: keyword.trim() || undefined });

  const reset = () => {
    setStatus(undefined);
    setKeyword('');
    setQuery({ status: undefined, keyword: undefined });
  };

  const appliedStatus = params.status as InvoiceStatus | undefined;
  const appliedKeyword = (params.keyword as string | undefined) ?? '';
  const appliedFilters = {
    status: appliedStatus,
    keyword: appliedKeyword || undefined,
  };
  const draftFilters = {
    status,
    keyword: keyword.trim() || undefined,
  };

  const clearStatus = () => {
    setStatus(undefined);
    setQuery({ status: undefined });
  };
  const clearKeyword = () => {
    setKeyword('');
    setQuery({ keyword: undefined });
  };

  const chipCandidates: Array<AppliedFilter | null> = [
    appliedStatus
      ? {
          key: 'status',
          label: `状态：${STATUS_LABELS[appliedStatus] ?? appliedStatus}`,
          onClear: clearStatus,
        }
      : null,
    appliedKeyword
      ? { key: 'keyword', label: `关键词：${appliedKeyword}`, onClear: clearKeyword }
      : null,
  ];
  const appliedChips = chipCandidates.filter((item): item is AppliedFilter => item !== null);

  /** 应用保存视图：草稿与已生效查询一次性覆盖。 */
  const applyView = (next: { status?: string; keyword?: string }) => {
    const nextStatus = next.status as InvoiceStatus | undefined;
    setStatus(nextStatus);
    setKeyword(next.keyword ?? '');
    setQuery({ status: nextStatus, keyword: next.keyword });
  };

  return {
    rows: data?.items ?? [],
    data,
    loading,
    error,
    reload,
    hasFilter: Boolean(params.status || params.keyword),
    // 筛选输入与动作
    status,
    setStatus,
    keyword,
    setKeyword,
    applyQuery,
    reset,
    applyView,
    appliedFilters,
    draftFilters,
    appliedChips,
    exportParams: {
      status: params.status as InvoiceStatus | undefined,
      keyword: params.keyword as string | undefined,
    },
    pagination: {
      current: (params.page as number) || 1,
      pageSize: (params.pageSize as number) || 20,
      total: data?.total ?? 0,
      onChange: setPage,
    },
  };
}