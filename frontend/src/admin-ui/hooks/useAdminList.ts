import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryClient as appQueryClient } from '../../lib/query-client';

/**
 * 后台列表 / 单资源数据 hook。
 *
 * 数据逻辑与渲染无关，只保留一份 —— 各页面各存一套的话，「失败不清空数据」
 * 「筛选变更重置页码」这类行为迟早会分叉。取数本身由 react-query 承担，
 * 这里只保留页面语义（页码重置、静默刷新、URL 同步）。
 */

/** 缓存键根：列表与单资源分开，页面之间的参数即使相同也不复用同一份结果。 */
const ADMIN_LIST_KEY = 'admin-list';
const ADMIN_RESOURCE_KEY = 'admin-resource';

/** react-query 的错误是 `unknown`；页面只要一段可展示的文案。 */
function toErrorMessage(error: unknown, fallback: string): string | null {
  if (!error) return null;
  return error instanceof Error ? error.message : fallback;
}

/**
 * 服务端分页列表（react-query 承载）。
 *
 * 取数交给 `useQuery`：请求竞态、失败保留上一份数据、页面切换复用缓存都由它保证，
 * 不再各页手写序号与 loading。已生效参数即缓存键 —— 草稿输入不进键，每种筛选 /
 * 页码各留一份结果；`keepPreviousData` 让新条件加载期间仍显示上一份数据，表格
 * 不整块闪空。实例 id 也进键：两个页面出现同样的参数时不得互相复用缓存。
 *
 * 「筛选变更重置页码」仍由本 hook 负责，否则会停在第 5 页而新筛选只有 2 页，
 * 显示空表。
 *
 * `TParams` 供页面声明本页查询参数的形状：声明后 `params.status` 等取值自带类型，
 * 不必再逐个 `as string | undefined`。默认仍是宽松字典，既有调用方无需改动；
 * 收紧 `initialParams` 与逐页删断言属后续批次。
 */
export function useAdminList<T, TParams extends Record<string, unknown> = Record<string, unknown>>(
  fetcher: (params: TParams) => Promise<T>,
  initialParams: Record<string, unknown> = {},
) {
  const [params, setParams] = useState<Record<string, unknown>>({
    page: 1,
    pageSize: 20,
    ...initialParams,
  });

  const instanceId = useId();
  const queryClient = useQueryClient();
  const paramsRef = useRef(params);
  paramsRef.current = params;

  /** 重新取当前条件：条件没变时键也不变，只能显式失效，否则「再点一次查询」没反应。 */
  const refetchIfUnchanged = useCallback(
    (next: Record<string, unknown>) => {
      if (JSON.stringify(next) !== JSON.stringify(paramsRef.current)) return;
      void queryClient.invalidateQueries({ queryKey: [ADMIN_LIST_KEY, instanceId] });
    },
    [queryClient, instanceId],
  );

  /** 更新查询参数。筛选变更必须重置页码，否则停在越界页码显示空表。 */
  const setQuery = useCallback(
    (patch: Record<string, unknown>, resetPage = true) => {
      const next = { ...paramsRef.current, ...patch, ...(resetPage ? { page: 1 } : {}) };
      refetchIfUnchanged(next);
      setParams(next);
    },
    [refetchIfUnchanged],
  );

  const setPage = useCallback(
    (page: number, pageSize?: number) => {
      const next = { ...paramsRef.current, page, ...(pageSize ? { pageSize } : {}) };
      refetchIfUnchanged(next);
      setParams(next);
    },
    [refetchIfUnchanged],
  );
  const {
    data: result,
    isFetching,
    error: queryError,
  } = useQuery({
    queryKey: [ADMIN_LIST_KEY, instanceId, params],
    queryFn: () => fetcher(params as TParams),
    placeholderData: keepPreviousData,
  });

  /** 写操作后失效本实例全部参数组合：当前筛选立即重取，其余留在缓存里按需再取。 */
  const reload = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: [ADMIN_LIST_KEY, instanceId] });
  }, [queryClient, instanceId]);

  return {
    data: result ?? null,
    loading: isFetching,
    error: toErrorMessage(queryError, '列表加载失败，请稍后刷新'),
    params: params as TParams,
    setQuery,
    setPage,
    reload,
  };
}

/**
 * 单对象 / 整表数据（react-query 承载）。
 *
 * 面向没有分页的「拉一份配置 / 一整个清单」：竞态保护与失败保留上一份数据由
 * `useQuery` 保证；`cacheKey` 给定时同一份资源在组件间共用缓存，不给则按实例
 * 隔离。`ttlMs` 落成 `staleTime`，窗口内重复挂载直接读缓存。
 *
 * `deps` 变化即换缓存键并重取，语义与原 `useEffect` 依赖数组一致，必须传**定长**
 * 且可序列化的值。
 *
 * `reload({ silent: true })` 用于 30 秒轮询与写后刷新：期间不点亮加载态，按钮不会
 * 每隔半分钟闪一次转圈。
 */
export interface AdminResourceOptions {
  /** 只有显式提供 key 才启用跨组件缓存，避免把带参数资源串在一起。 */
  cacheKey?: string;
  /** 成功响应的缓存时长；默认 30 秒。 */
  ttlMs?: number;
}

/** 写操作完成后可按领域清除缓存；不传 key 则清空所有后台资源缓存。 */
export function invalidateAdminResourceCache(cacheKey?: string) {
  void appQueryClient.invalidateQueries({
    queryKey: cacheKey ? [ADMIN_RESOURCE_KEY, cacheKey] : [ADMIN_RESOURCE_KEY],
  });
}

export function useAdminResource<T>(
  fetcher: () => Promise<T>,
  deps: readonly unknown[] = [],
  options: AdminResourceOptions = {},
) {
  const instanceId = useId();
  const cacheKey = options.cacheKey ?? instanceId;
  const ttlMs = options.ttlMs ?? 30_000;

  const {
    data: result,
    isFetching,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: [ADMIN_RESOURCE_KEY, cacheKey, ...deps],
    queryFn: () => fetcher(),
    staleTime: ttlMs,
  });

  const silent = useRef(false);
  const reload = useCallback(
    async (opts?: { silent?: boolean; force?: boolean }) => {
      silent.current = Boolean(opts?.silent);
      try {
        await refetch();
      } finally {
        silent.current = false;
      }
    },
    [refetch],
  );

  return {
    data: result ?? null,
    loading: isFetching && !silent.current,
    error: toErrorMessage(queryError, '资源加载失败，请稍后刷新'),
    reload,
  };
}

type UrlFilterValue = string | number | boolean | undefined | null;

/**
 * 从**实时地址栏**取当前查询参数。
 *
 * 不能用 `useSearchParams()` 给的快照：那只是本次渲染开始时的值。同一轮里
 * 两个 hook 先后写 URL（筛选写回 + `?id=` 详情）时，第二个写者拿到的快照里
 * 还没有第一个写者刚写进去的键，于是它把对方的键冲掉 ——
 * 「从全部模型点编辑」跳回渠道时 `?id=` 就是这样丢的。
 *
 * 实时值取自 `window.location.search`，每次写之前重新读一次。
 */
function currentSearchParams(): URLSearchParams {
  return new URLSearchParams(window.location.search);
}

/**
 * 已生效的筛选条件 → 地址栏同步（单向写回）。
 *
 * 三条刻意约束：
 *   · 只同步传入的键 —— 分页、排序这类瞬时状态不进 URL，分享链接不会停在第 7 页；
 *   · 用 `replace` —— 每筛一次都压一条历史，后退键就再也退不出页面了；
 *   · 其它查询参数原样保留 —— 详情抽屉的 `?id=` 不受影响。
 *
 * 读取侧由页面在 `useState` 初始化时完成（同步，避免先发一次空筛选请求）。
 */
export function useAdminUrlFilterSync(applied: Record<string, UrlFilterValue>) {
  const [, setSearchParams] = useSearchParams();
  // setSearchParams 的引用随 searchParams 变化；放进依赖会让「写 URL → 引用变 →
  // 再写一次」多跑一轮。用 ref 取最新实现，只按筛选内容变化触发。
  const setSearchParamsRef = useRef(setSearchParams);
  setSearchParamsRef.current = setSearchParams;

  // undefined 也要占位，否则「重置」时 JSON 会丢掉该键，URL 上的旧筛选清不掉
  const serialized = JSON.stringify(applied, (_key, value) => (value === undefined ? null : value));

  useEffect(() => {
    const values = JSON.parse(serialized) as Record<string, UrlFilterValue>;
    setSearchParamsRef.current(
      () => {
        // 从实时地址栏取 prev，不用 hook 的快照 —— 别的 hook 刚写进去的键不能丢
        const next = currentSearchParams();
        for (const [key, value] of Object.entries(values)) {
          next.delete(key);
          if (value !== undefined && value !== null && value !== '') next.set(key, String(value));
        }
        return next;
      },
      { replace: true },
    );
  }, [serialized]);
}

/**
 * 详情浮层与地址栏 `?id=` 的双向同步。
 *
 * 任务与工单原先只支持「带 id 进来」，从列表打开详情却不写回地址栏：刷新后
 * 详情消失、分享链接也打不开同一条记录。这里把 id 作为唯一真相，打开即写入、
 * 关闭即移除；筛选写回仍由 `useAdminUrlFilterSync` 负责，两边基于
 * URLSearchParams 合并，不互相覆盖。
 *
 * 参数名可定制（`param = 'id'`）：同一页里可能同时存在两类抽屉（支付页的
 * 订单详情 `orderId` 与对账明细 `runId`），语义不同就不能共用 `id`。
 * 默认值不变，既有调用方无需改动。
 */
export function useAdminDetailParam(param = 'id') {
  const [searchParams, setSearchParams] = useSearchParams();
  const id = searchParams.get(param) || null;

  const setId = useCallback(
    (next: string | null) => {
      setSearchParams(
        () => {
          // 从实时地址栏取 prev，不用 hook 的快照 ——
          // 筛选写回可能刚改过同一个 query，同轮里互相覆盖会把对方的键冲掉
          const params = currentSearchParams();
          if (next) params.set(param, next);
          else params.delete(param);
          return params;
        },
        { replace: true },
      );
    },
    [setSearchParams, param],
  );

  return [id, setId] as const;
}
