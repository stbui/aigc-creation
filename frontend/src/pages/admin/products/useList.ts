import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { AppliedFilter } from './components';
import { adminProductsApi } from './api';
import { GRANT_TYPE_LABELS, PRODUCTS_QUERY_KEY, STATUS_LABELS } from './constants';
import { useAdminUrlFilterSync } from './hooks';
import { queryErrorMessage } from './utils';

type ProductStatus = 'active' | 'offline';
type GrantType = 'immediate' | 'manual';

function readStatus(searchParams: URLSearchParams): ProductStatus | undefined {
  const value = searchParams.get('status');
  return value === 'active' || value === 'offline' ? value : undefined;
}

function readGrantType(searchParams: URLSearchParams): GrantType | undefined {
  const value = searchParams.get('grantType');
  return value === 'immediate' || value === 'manual' ? value : undefined;
}

/**
 * 商品列表：全量拉取 + 客户端筛选分页。
 *
 * 商品是运营维护的小数据集（几十条），全量拉取比服务端分页更符合「一眼看全卖
 * 什么」的心智 —— 统计卡也始终基于完整目录计算，不受筛选影响。分页只解决渲染
 * 长度，不改变数据口径。故整表一次拉取挂 `PRODUCTS_QUERY_KEY`，不做服务端分页。
 *
 * 草稿输入与已生效查询分离：改条件即时筛选（无需等请求），但只有已生效值回写
 * URL —— 分享链接与同事看到的是同一份数据。筛选把结果缩到当前页之外时回落到
 * 末页，避免停在一页空白。
 *
 * `?create=1` 深链意图（命令面板「新建商品」）只打开表单、不自动保存，由
 * page 层消费后忽略；`useList` 不管它。
 */
export function useList() {
  const [searchParams] = useSearchParams();

  const initialStatus = readStatus(searchParams);
  const initialGrantType = readGrantType(searchParams);
  const initialQ = searchParams.get('q') ?? '';

  const [q, setQ] = useState(initialQ);
  const [status, setStatus] = useState<ProductStatus | undefined>(initialStatus);
  const [grantType, setGrantType] = useState<GrantType | undefined>(initialGrantType);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const queryClient = useQueryClient();
  const {
    data,
    isFetching: loading,
    error: queryError,
  } = useQuery({
    queryKey: [PRODUCTS_QUERY_KEY, 'catalog'],
    queryFn: () => adminProductsApi.list(),
  });

  /** 新建 / 改价 / 上下架后失效本域：目录与统计卡一起重取。 */
  const reload = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: [PRODUCTS_QUERY_KEY] });
  }, [queryClient]);

  const error = queryErrorMessage(queryError, '商品加载失败，请稍后刷新');
  const rows = useMemo(() => data ?? [], [data]);

  const filteredRows = useMemo(() => {
    const keyword = q.trim().toLowerCase();
    const matched = rows.filter((row) => {
      if (status && row.status !== status) return false;
      if (grantType && row.grantType !== grantType) return false;
      if (!keyword) return true;
      return row.name.toLowerCase().includes(keyword) || row.sku.toLowerCase().includes(keyword);
    });
    // 卡片按「排序」字段升序展示：运营在前台排的序就是这里看到的序。
    // 排序值相同时保持接口返回的原始相对次序（Array.prototype.sort 稳定）。
    return matched.sort((a, b) => a.sortOrder - b.sortOrder);
  }, [rows, q, status, grantType]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  // 筛选把结果缩到当前页之外时回落到末页，避免停在一页空白。
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const pageRows = useMemo(
    () => filteredRows.slice((page - 1) * pageSize, page * pageSize),
    [filteredRows, page, pageSize],
  );

  const hasFilter = Boolean(status || grantType || q.trim());

  useAdminUrlFilterSync({
    status,
    grantType,
    q: q.trim() || undefined,
  });

  const changeQ = useCallback((next: string) => {
    setQ(next);
    setPage(1);
  }, []);
  const changeStatus = useCallback((next: ProductStatus | undefined) => {
    setStatus(next);
    setPage(1);
  }, []);
  const changeGrantType = useCallback((next: GrantType | undefined) => {
    setGrantType(next);
    setPage(1);
  }, []);
  const resetFilters = useCallback(() => {
    setQ('');
    setStatus(undefined);
    setGrantType(undefined);
    setPage(1);
  }, []);
  const changePage = useCallback((next: number, nextSize: number) => {
    setPage(next);
    setPageSize(nextSize);
  }, []);

  const appliedChips: AppliedFilter[] = useMemo(() => {
    const candidates: Array<AppliedFilter | null> = [
      q.trim() ? { key: 'q', label: `关键词：${q.trim()}`, onClear: () => changeQ('') } : null,
      status
        ? {
            key: 'status',
            label: `状态：${STATUS_LABELS[status]}`,
            onClear: () => changeStatus(undefined),
          }
        : null,
      grantType
        ? {
            key: 'grantType',
            label: `发放：${GRANT_TYPE_LABELS[grantType]}`,
            onClear: () => changeGrantType(undefined),
          }
        : null,
    ];
    return candidates.filter((item): item is AppliedFilter => item !== null);
  }, [q, status, grantType, changeQ, changeStatus, changeGrantType]);

  return {
    rows: filteredRows,
    pageRows,
    total: filteredRows.length,
    statsSource: rows,
    page,
    pageSize,
    loading,
    error,
    hasFilter,
    appliedChips,
    // 筛选输入与动作
    q,
    setQ: changeQ,
    status,
    setStatus: changeStatus,
    grantType,
    setGrantType: changeGrantType,
    resetFilters,
    changePage,
    reload,
  };
}
