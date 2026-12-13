import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AppliedFilter } from './components';
import { marketingApi } from './api';
import { CAMPAIGNS_QUERY_KEY, EFFECTIVE_META, TYPE_LABEL } from './constants';
import { useAdminUrlFilterSync } from './hooks';
import type { AdminCampaign, CampaignType } from './types';
import { queryErrorMessage } from './utils';

type Effective = AdminCampaign['effective'];

/**
 * 限时活动列表：服务端分页 + 草稿筛选 + URL 同步 + 已生效条件回显。
 *
 * 服务端分页：改条件即发请求，与账单 / 优惠券页同构。输入草稿与已生效查询
 * 分离 —— 关键词输入框改动不立即发请求，只有「查询」或回车才提交；类型 /
 * 生效状态下拉改动即时提交（它们是离散枚举，没有「打一半」的中间态）。URL 只
 * 同步已生效条件，刷新、深链与浏览器前进后退都能恢复。
 */
export function useList() {
  const [searchParams] = useSearchParams();
  const initialKeyword = searchParams.get('keyword') ?? '';
  const initialFrom = searchParams.get('from') ?? '';
  const initialTo = searchParams.get('to') ?? '';
  // 地址栏参数不可信: 只接受筛选下拉里真实存在的派生生效态 / 类型
  const rawEffective = searchParams.get('effective');
  const initialEffective =
    rawEffective && rawEffective in EFFECTIVE_META ? (rawEffective as Effective) : undefined;
  const rawType = searchParams.get('type');
  const initialType = rawType && rawType in TYPE_LABEL ? (rawType as CampaignType) : undefined;

  const [keyword, setKeyword] = useState(initialKeyword);
  const [type, setType] = useState<CampaignType | undefined>(initialType);
  const [effective, setEffective] = useState<Effective | undefined>(initialEffective);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);

  const [params, setParams] = useState<Record<string, unknown>>({
    page: 1,
    pageSize: 20,
    keyword: initialKeyword || undefined,
    type: initialType,
    effective: initialEffective,
    from: initialFrom || undefined,
    to: initialTo || undefined,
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
    queryKey: [CAMPAIGNS_QUERY_KEY, 'list', params],
    queryFn: () =>
      marketingApi.campaigns({
        page: params.page as number,
        pageSize: params.pageSize as number,
        keyword: params.keyword as string | undefined,
        type: params.type as string | undefined,
        effective: params.effective as string | undefined,
        from: params.from as string | undefined,
        to: params.to as string | undefined,
      }),
    placeholderData: keepPreviousData,
  });

  /** 新建 / 编辑 / 启停 / 删除后失效本域：列表立即重取。 */
  const reload = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: [CAMPAIGNS_QUERY_KEY] });
  }, [queryClient]);

  const error = queryErrorMessage(queryError, '列表加载失败，请稍后刷新');

  // 只同步已生效的筛选, 不同步分页 —— 分页是瞬时状态, 不进 URL
  useAdminUrlFilterSync({
    keyword: params.keyword as string | undefined,
    type: params.type as string | undefined,
    effective: params.effective as string | undefined,
    from: params.from as string | undefined,
    to: params.to as string | undefined,
  });

  const hasFilter = Boolean(
    params.keyword || params.type || params.effective || params.from || params.to,
  );
  const rows = data?.items ?? [];

  const applyFilters = () =>
    setQuery({
      keyword: keyword.trim() || undefined,
      type,
      effective,
      from: from || undefined,
      to: to || undefined,
    });
  const changeType = (value: CampaignType | undefined) => {
    setType(value);
    setQuery({ type: value });
  };
  const changeEffective = (value: Effective | undefined) => {
    setEffective(value);
    setQuery({ effective: value });
  };
  const resetFilters = () => {
    setKeyword('');
    setType(undefined);
    setEffective(undefined);
    setFrom('');
    setTo('');
    setQuery({
      keyword: undefined,
      type: undefined,
      effective: undefined,
      from: undefined,
      to: undefined,
    });
  };

  const appliedKeyword = (params.keyword as string | undefined) ?? '';
  const appliedType = params.type as string | undefined;
  const appliedEffective = params.effective as string | undefined;
  const appliedFrom = (params.from as string | undefined) ?? '';
  const appliedTo = (params.to as string | undefined) ?? '';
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
    appliedType
      ? {
          key: 'type',
          label: `类型：${TYPE_LABEL[appliedType as keyof typeof TYPE_LABEL] ?? appliedType}`,
          onClear: () => {
            setType(undefined);
            setQuery({ type: undefined });
          },
        }
      : null,
    appliedEffective
      ? {
          key: 'effective',
          label: `生效状态：${EFFECTIVE_META[appliedEffective as Effective]?.label ?? appliedEffective}`,
          onClear: () => {
            setEffective(undefined);
            setQuery({ effective: undefined });
          },
        }
      : null,
    appliedFrom || appliedTo
      ? {
          key: 'date',
          label: `活动时间：${appliedFrom || '不限'} 至 ${appliedTo || '不限'}`,
          onClear: () => {
            setFrom('');
            setTo('');
            setQuery({ from: undefined, to: undefined });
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
    setPage,
    // 筛选
    keyword,
    setKeyword,
    type,
    setType: changeType,
    effective,
    from,
    to,
    setFrom,
    setTo,
    setEffective: changeEffective,
    appliedChips,
    hasFilter,
    applyFilters,
    resetFilters,
  };
}
