import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAdmin, useAdminUrlFilterSync, useCreditDirectory } from './hooks';
import { useSelectionPrune } from '~/admin-ui/components/admin';
import type { AppliedFilter } from './components';

type AccountStatus = 'normal' | 'deleted';

/**
 * 积分账本列表：服务端分页 + 草稿筛选 + URL 同步 + 勾选裁剪。
 *
 * 目录 hook 是 `useCreditDirectory`（在 `hooks.ts`）：初始化参数来自 URL，首次
 * 请求即带筛选；`useAdminList` 负责竞态、失败保留与页码重置。本文件在其上包一层
 * 筛选草稿态与已生效条件回显 —— 与 products 的 `useList` 同构。
 *
 * 草稿与已生效查询分离：改输入框不立即发请求，点「查询」才提交；URL 只同步
 * 已生效条件，刷新 / 深链都能恢复。
 *
 * 筛选口径统一为用户邮箱。勾选的是账户（`userId`）而非积分记录：筛选 / 翻页后
 * 上一屏的 userId 不再与屏幕对应，批量注销必须清空（不可逆动作以「以为选的是
 * 这一页」最危险）。
 * 已注销视图下勾选 = 物理清除，正常视图下 = 软注销，两种都可勾、只排除自己。
 */
export function useList() {
  const { can, me } = useAdmin();
  const [searchParams] = useSearchParams();

  const initialEmail = searchParams.get('email') ?? '';
  const initialStatus = (searchParams.get('status') as AccountStatus | null) ?? 'normal';
  const initialFrom = searchParams.get('from') ?? '';
  const initialTo = searchParams.get('to') ?? '';

  const [email, setEmail] = useState(initialEmail);
  const [status, setStatus] = useState<AccountStatus | undefined>(
    initialStatus === 'deleted' ? 'deleted' : 'normal',
  );

  const [selected, setSelected] = useState<string[]>([]);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);

  const { data, loading, error, params, setQuery, setPage, reload } = useCreditDirectory(
    initialEmail,
    initialStatus,
    initialFrom,
    initialTo,
  );

  const rows = data?.items ?? [];
  /** 当前视图：normal = 未注销（可软注销）；deleted = 已注销（只能物理清除） */
  const appliedStatus = (params.status as AccountStatus | undefined) ?? 'normal';
  const purging = appliedStatus === 'deleted';

  // 只同步已生效的筛选，不同步分页
  useAdminUrlFilterSync({
    email: params.email as string | undefined,
    status: appliedStatus,
    from: params.from as string | undefined,
    to: params.to as string | undefined,
  });

  // 筛选 / 翻页后清空勾选：批量注销是不可逆动作，屏幕与勾选集必须一致
  useEffect(() => {
    setSelected([]);
  }, [params]);

  const selectedRows = rows.filter((row) => selected.includes(row.userId));
  const visibleIds = useMemo(() => rows.map((row) => row.userId), [rows]);
  useSelectionPrune(setSelected, visibleIds);

  const applyQuery = useCallback(
    () => setQuery({ email: email.trim() || undefined, from: from || undefined, to: to || undefined }),
    [setQuery, email, from, to],
  );
  const applyDatePreset = useCallback((preset: 'today' | 'yesterday' | '7d' | '30d') => {
    const today = new Date();
    const end = new Date(today);
    if (preset === 'yesterday') end.setDate(end.getDate() - 1);
    const start = new Date(end);
    if (preset === '7d') start.setDate(start.getDate() - 6);
    if (preset === '30d') start.setDate(start.getDate() - 29);
    const iso = (date: Date) => date.toISOString().slice(0, 10);
    const nextFrom = iso(start);
    const nextTo = iso(end);
    setFrom(nextFrom);
    setTo(nextTo);
    setQuery({ from: nextFrom, to: nextTo });
  }, [setQuery]);

  const reset = useCallback(() => {
    setEmail('');
    setFrom('');
    setTo('');
    setQuery({ email: undefined, from: undefined, to: undefined });
  }, [setQuery]);

  const pageSummary = useMemo(
    () =>
      rows.reduce(
        (acc, r) => ({ balance: acc.balance + r.balance, expiring: acc.expiring + r.expiringSoon }),
        { balance: 0, expiring: 0 },
      ),
    [rows],
  );

  const hasFilter = Boolean(params.email || params.from || params.to);
  const appliedEmail = (params.email as string | undefined) ?? '';
  const appliedFrom = (params.from as string | undefined) ?? '';
  const appliedTo = (params.to as string | undefined) ?? '';
  const chipCandidates: Array<AppliedFilter | null> = [
    appliedEmail
      ? {
          key: 'email',
          label: `邮箱：${appliedEmail}`,
          onClear: () => {
            setEmail('');
            setQuery({ email: undefined });
          },
        }
      : null,
    appliedFrom || appliedTo
      ? {
          key: 'date',
          label: `注册日期：${appliedFrom || '不限'} 至 ${appliedTo || '不限'}`,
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
    params,
    setPage,
    // 筛选
    email,
    setEmail,
    from,
    to,
    setFrom,
    setTo,
    status,
    setStatus,
    appliedStatus,
    purging,
    applyQuery,
    applyDatePreset,
    reset,
    appliedChips,
    hasFilter,
    // 勾选与批量删除
    selected,
    setSelected,
    selectedRows,
    canDeleteUsers: can('user.delete'),
    pageSummary,
    me,
  };
}
