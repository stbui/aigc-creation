import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { AppliedFilter } from './components';
import { adminPromptsApi } from './api';
import { DEFAULT_SORT, MODALITY_LABEL } from './constants';
import { modalityLabel, parseSort } from './utils';
import { useAdminList, useAdminUrlFilterSync } from './hooks';
import type { AdminPrompt, AdminPromptListResult } from './types';

/**
 * 提示词库列表：服务端分页 + 草稿筛选 + URL 同步 + 已生效条件回显。
 *
 * 服务端分页：改条件即发请求，与活动 / 账单页同构。输入草稿与已生效查询分离
 * —— 关键词改动不立即发请求，只有「查询」或回车才提交；分类 / 模态 / 状态下拉
 * 改动即时提交。URL 只同步已生效条件与排序，刷新、深链与前进后退都能恢复。
 */
export function useList() {
  const [searchParams] = useSearchParams();
  const initialKeyword = searchParams.get('keyword') ?? '';
  const initialCategory = searchParams.get('category') || undefined;
  const rawModality = searchParams.get('modality');
  const initialModality =
    rawModality && rawModality in MODALITY_LABEL ? rawModality : undefined;
  const rawEnabled = searchParams.get('enabled');
  const initialEnabled =
    rawEnabled === 'true' || rawEnabled === 'false' ? rawEnabled : undefined;
  const initialSort = parseSort(searchParams.get('sort'));

  const [keyword, setKeyword] = useState(initialKeyword);
  const [category, setCategory] = useState<string | undefined>(initialCategory);
  const [modality, setModality] = useState<string | undefined>(initialModality);
  const [enabled, setEnabled] = useState<string | undefined>(initialEnabled);

  const fetcher = useCallback(
    (params: Record<string, unknown>) =>
      adminPromptsApi.list({
        page: params.page as number,
        pageSize: params.pageSize as number,
        keyword: params.keyword as string | undefined,
        category: params.category as string | undefined,
        modality: params.modality as string | undefined,
        enabled: params.enabled as boolean | undefined,
        // 取消排序时 AdminDataTable 给 null；不能让它变成 `sort=null` 发出去
        sort: typeof params.sort === 'string' ? params.sort : undefined,
      }),
    [],
  );

  const { data, loading, error, params, setQuery, setPage, reload } =
    useAdminList<AdminPromptListResult>(fetcher, {
      keyword: initialKeyword || undefined,
      category: initialCategory,
      modality: initialModality,
      enabled: initialEnabled === undefined ? undefined : initialEnabled === 'true',
      sort: initialSort,
    });

  const appliedSort = parseSort(typeof params.sort === 'string' ? params.sort : null);

  // 只同步已生效的筛选，不同步分页。排序不是筛选：不进 hasFilter，但刷新后要能保住
  useAdminUrlFilterSync({
    keyword: params.keyword as string | undefined,
    category: params.category as string | undefined,
    modality: params.modality as string | undefined,
    enabled: params.enabled as boolean | undefined,
    sort: appliedSort === DEFAULT_SORT ? undefined : appliedSort,
  });

  const hasFilter = Boolean(
    params.keyword || params.category || params.modality || params.enabled !== undefined,
  );
  const rows = data?.items ?? [];
  const categories = data?.categories ?? [];

  const applyFilters = () =>
    setQuery({
      keyword: keyword.trim() || undefined,
      category,
      modality,
      enabled: enabled === undefined ? undefined : enabled === 'true',
    });

  const resetFilters = () => {
    setKeyword('');
    setCategory(undefined);
    setModality(undefined);
    setEnabled(undefined);
    setQuery({
      keyword: undefined,
      category: undefined,
      modality: undefined,
      enabled: undefined,
      // 与用户列表一致：清除筛选时排序一并回到默认
      sort: DEFAULT_SORT,
    });
  };

  const appliedKeyword = (params.keyword as string | undefined) ?? '';
  const appliedCategory = params.category as string | undefined;
  const appliedModality = params.modality as string | undefined;
  const appliedEnabled = params.enabled as boolean | undefined;
  const chipCandidates: Array<AppliedFilter | null> = [
    appliedKeyword
      ? {
          key: 'keyword',
          label: `关键词：${appliedKeyword}`,
          onClear: () => {
            setKeyword('');
            setQuery({ keyword: undefined });
          },
        }
      : null,
    appliedCategory
      ? {
          key: 'category',
          label: `分类：${appliedCategory}`,
          onClear: () => {
            setCategory(undefined);
            setQuery({ category: undefined });
          },
        }
      : null,
    appliedModality
      ? {
          key: 'modality',
          label: `模态：${modalityLabel(appliedModality)}`,
          onClear: () => {
            setModality(undefined);
            setQuery({ modality: undefined });
          },
        }
      : null,
    appliedEnabled !== undefined
      ? {
          key: 'enabled',
          label: `状态：${appliedEnabled ? '已启用' : '已停用'}`,
          onClear: () => {
            setEnabled(undefined);
            setQuery({ enabled: undefined });
          },
        }
      : null,
  ];
  const appliedChips = chipCandidates.filter((item): item is AppliedFilter => item !== null);

  return {
    rows,
    data,
    loading,
    error,
    reload,
    setQuery,
    setPage,
    appliedSort,
    categories,
    // 筛选
    keyword,
    setKeyword,
    category,
    setCategory,
    modality,
    setModality,
    enabled,
    setEnabled,
    appliedChips,
    hasFilter,
    applyFilters,
    resetFilters,
  };
}
