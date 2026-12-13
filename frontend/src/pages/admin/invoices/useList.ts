import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminInvoicesApi } from './api';
import type { AppliedFilter } from './components';
import { INVOICES_QUERY_KEY, STATUS_LABELS } from './constants';
import { useAdminUrlFilterSync } from './hooks';
import type { InvoiceStatus } from './types';
import { queryErrorMessage } from './utils';

const INVOICE_STATUSES: InvoiceStatus[] = ['pending', 'issued', 'rejected', 'red_flushed'];

function readInitialStatus(params: URLSearchParams): InvoiceStatus | undefined {
  const value = params.get('status');
  return INVOICE_STATUSES.includes(value as InvoiceStatus) ? (value as InvoiceStatus) : undefined;
}

/**
 * 发票列表取数（scheme 名 `useList`）：筛选、URL 同步与条件芯片。
 *
 * 深链 / 刷新后保留筛选：财务之间传「待开具的这批」直接发地址。初始值直接进查询
 * 参数，首次请求即带筛选。草稿（`status` / `keyword`）与已生效查询（`params`）
 * 分开：只在「查询」或回车时提交，避免每键一次请求。URL 只同步已生效条件，不同步
 * 分页。
 *
 * 已生效参数即缓存键，`placeholderData` 让翻页时仍显示上一页，表格不整块闪空。
 */
export function useList() {
  const [searchParams] = useSearchParams();
  const initialStatus = readInitialStatus(searchParams);
  const initialKeyword = searchParams.get('keyword') ?? '';

  const [status, setStatus] = useState<InvoiceStatus | undefined>(initialStatus);
  const [keyword, setKeyword] = useState(initialKeyword);

  const [params, setParams] = useState<Record<string, unknown>>({
    page: 1,
    pageSize: 20,
    status: initialStatus,
    keyword: initialKeyword || undefined,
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
    queryKey: [INVOICES_QUERY_KEY, 'list', params],
    queryFn: () =>
      adminInvoicesApi.list({
        status: params.status as InvoiceStatus | undefined,
        keyword: params.keyword as string | undefined,
        limit: params.pageSize as number,
        offset: ((params.page as number) - 1) * (params.pageSize as number),
      }),
    placeholderData: keepPreviousData,
  });

  /** 开具 / 驳回 / 冲红后失效本域：列表立即重取。 */
  const reload = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: [INVOICES_QUERY_KEY] });
  }, [queryClient]);

  const error = queryErrorMessage(queryError, '列表加载失败，请稍后刷新');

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
