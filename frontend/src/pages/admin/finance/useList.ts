import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminAnalyticsApi } from './api';
import { useAdminResource, useAdminUrlFilterSync } from './hooks';
import { defaultRange } from './utils';
import type { FinanceAnalyticsView } from './types';

function isDate(value: string | null): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

/**
 * 财务分析取数（scheme 名 `useList`）：区间草稿 / 已生效区间 / URL 同步与取数。
 *
 * 初始区间优先读地址栏：分享出去的「看某月实收」链接必须能还原同一区间，
 * 读不到才回落近 30 天。日期格式是 `YYYY-MM-DD`，其它值一律忽略。
 *
 * 输入框改动不触发请求，点「查询」才生效 —— 草稿（`from`/`to`）与已生效
 * （`applied`）分开。只有已生效的区间写回地址栏：输入框里还没点查询的日期
 * 不进 URL，否则刷新与分享会带上用户还没确认的条件。
 *
 * 单位是**积分**（内部计价单位），与概览页「订单收入（元）」不是同一笔账。
 */
export function useList() {
  const [searchParams] = useSearchParams();

  const initial = useMemo(() => {
    const fallback = defaultRange();
    const fromParam = searchParams.get('from');
    const toParam = searchParams.get('to');
    return {
      from: isDate(fromParam) ? fromParam : fallback.from,
      to: isDate(toParam) ? toParam : fallback.to,
    };
  }, [searchParams]);

  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [applied, setApplied] = useState(initial);

  useAdminUrlFilterSync({ from: applied.from, to: applied.to });

  const fetcher = useCallback(
    () => adminAnalyticsApi.finance({ from: applied.from, to: applied.to }),
    [applied.from, applied.to],
  );
  const { data, loading, error, reload } = useAdminResource<FinanceAnalyticsView>(fetcher, [
    applied.from,
    applied.to,
  ]);

  const apply = useCallback(() => setApplied({ from, to }), [from, to]);
  const reset = useCallback(() => {
    const next = defaultRange();
    setFrom(next.from);
    setTo(next.to);
    setApplied(next);
  }, []);

  return {
    data,
    loading,
    error,
    reload,
    // 区间草稿与动作
    from,
    to,
    setFrom,
    setTo,
    applied,
    apply,
    reset,
  };
}