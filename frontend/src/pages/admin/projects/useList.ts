import { useCallback, useEffect, useState } from 'react';
import { adminAssetsApi } from './api';
import type { AdminProjectListResult } from './types';

export function useList() {
  const [keyword, setKeyword] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState<AdminProjectListResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(
        await adminAssetsApi.listProjects({
          page,
          pageSize,
          keyword: appliedKeyword || undefined,
        }),
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '项目列表加载失败');
    } finally {
      setLoading(false);
    }
  }, [appliedKeyword, page, pageSize, reloadKey]);

  useEffect(() => void load(), [load]);

  const applyFilters = () => {
    const next = keyword.trim();
    setPage(1);
    if (next === appliedKeyword) reload();
    else setAppliedKeyword(next);
  };
  const resetFilters = () => {
    setKeyword('');
    setAppliedKeyword('');
    setPage(1);
    if (!appliedKeyword) reload();
  };

  return {
    keyword,
    appliedKeyword,
    data,
    loading,
    error,
    page,
    pageSize,
    setKeyword,
    applyFilters,
    resetFilters,
    setPage,
    setPageSize,
    reload,
  };
}
