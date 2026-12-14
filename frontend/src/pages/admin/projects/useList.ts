import { useCallback, useState } from 'react';
import { adminProjectsApi } from './api';
import { useAdminList } from './hooks';
import { numberParam, optionalString } from '~/admin-ui/lib/listParams';
import type { AdminProjectListResult } from './types';

/**
 * 项目分类列表：草稿筛选 + 已生效查询 + 服务端分页。
 *
 * 取数交给 `useAdminList`（react-query 承载）：请求竞态、失败保留上一份数据、
 * 筛选变更重置页码都由共享 hook 保证，本文件只保留项目页自己的筛选草稿与
 * 返回形状。输入框改动不立即请求，点「查询」或回车才提交。
 */
export function useList() {
  const [keyword, setKeyword] = useState('');
  const [email, setEmail] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const fetcher = useCallback(
    (raw: Record<string, unknown>) =>
      adminProjectsApi.list({
        page: numberParam(raw.page, 1),
        pageSize: numberParam(raw.pageSize, 20),
        keyword: optionalString(raw.keyword),
        email: optionalString(raw.email),
        from: optionalString(raw.from),
        to: optionalString(raw.to),
      }),
    [],
  );

  const { data, loading, error, params, setQuery, setPage, reload } =
    useAdminList<AdminProjectListResult>(fetcher);

  const appliedKeyword = optionalString(params.keyword) ?? '';
  const appliedEmail = optionalString(params.email) ?? '';
  const appliedFrom = optionalString(params.from) ?? '';
  const appliedTo = optionalString(params.to) ?? '';

  /** 只提交草稿；`setQuery` 会把页码重置为 1，条件未变时触发一次重取。 */
  const applyFilters = () =>
    setQuery({
      keyword: keyword.trim() || undefined,
      email: email.trim() || undefined,
      from: from || undefined,
      to: to || undefined,
    });

  const resetFilters = () => {
    setKeyword('');
    setEmail('');
    setFrom('');
    setTo('');
    setQuery({
      keyword: undefined,
      email: undefined,
      from: undefined,
      to: undefined,
    });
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
    page: numberParam(params.page, 1),
    pageSize: numberParam(params.pageSize, 20),
    setKeyword,
    setEmail,
    setFrom,
    setTo,
    applyFilters,
    resetFilters,
    setPage,
    reload,
  };
}
