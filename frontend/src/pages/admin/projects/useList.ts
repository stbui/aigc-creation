import { useCallback, useEffect, useState } from 'react';
import { adminProjectsApi } from './api';
import type { AdminProjectListResult } from './types';

export function useList() {
  const [keyword, setKeyword] = useState('');
  const [email, setEmail] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [appliedEmail, setAppliedEmail] = useState('');
  const [appliedFrom, setAppliedFrom] = useState('');
  const [appliedTo, setAppliedTo] = useState('');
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
        await adminProjectsApi.list({
          page,
          pageSize,
          keyword: appliedKeyword || undefined,
          email: appliedEmail || undefined,
          from: appliedFrom || undefined,
          to: appliedTo || undefined,
        }),
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '项目列表加载失败');
    } finally {
      setLoading(false);
    }
  }, [appliedEmail, appliedFrom, appliedKeyword, appliedTo, page, pageSize, reloadKey]);

  useEffect(() => void load(), [load]);

  const applyFilters = () => {
    const next = {
      keyword: keyword.trim(),
      email: email.trim(),
      from,
      to,
    };
    const unchanged =
      next.keyword === appliedKeyword &&
      next.email === appliedEmail &&
      next.from === appliedFrom &&
      next.to === appliedTo;
    setPage(1);
    setAppliedKeyword(next.keyword);
    setAppliedEmail(next.email);
    setAppliedFrom(next.from);
    setAppliedTo(next.to);
    if (unchanged) reload();
  };
  const resetFilters = () => {
    setKeyword('');
    setEmail('');
    setFrom('');
    setTo('');
    setAppliedKeyword('');
    setAppliedEmail('');
    setAppliedFrom('');
    setAppliedTo('');
    setPage(1);
    if (!appliedKeyword && !appliedEmail && !appliedFrom && !appliedTo) reload();
  };

  return {
    keyword,
    email,
    from,
    to,
    appliedKeyword,
    appliedEmail,
    appliedFrom,
    appliedTo,
    data,
    loading,
    error,
    page,
    pageSize,
    setKeyword,
    setEmail,
    setFrom,
    setTo,
    applyFilters,
    resetFilters,
    setPage,
    setPageSize,
    reload,
  };
}
