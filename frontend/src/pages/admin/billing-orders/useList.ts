import { useCallback, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { AppliedFilter } from './components';
import { adminBillingOrdersApi } from './api';
import { BILLING_MODE_LABELS, REVIEW_OPTION, STATUS_LABELS } from './constants';
import { useAdminList, useAdminUrlFilterSync } from './hooks';
import type { BillingOrderListResult } from './types';

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

function numberValue(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/**
 * 账单列表的筛选字段：草稿态与已生效查询共用同一形状。
 *
 * 用 type alias 而不是 interface —— `SavedViewBar` 收 `AdminViewFilters`
 * （`Record<string, string | undefined>`），只有对象类型别名带隐式索引签名，
 * interface 会在传参处报缺索引签名。
 */
export type BillingFilterValues = {
  status?: string;
  billingMode?: string;
  model?: string;
  userEmail?: string;
  taskId?: string;
  from?: string;
  to?: string;
};

interface UseListOptions {
  /** 已生效查询变化时通知页面清理跨页勾选。 */
  onQueryChange?: () => void;
}

/**
 * 账单列表的筛选、URL 同步与已生效条件回显。
 *
 * 输入草稿与已生效查询分离：下拉与输入框改动不立即发请求，只有「查询」或回车
 * 才提交。URL 只同步已生效条件，刷新、深链（任务 / 工作台的 `taskId` / `status`
 * 入口）与浏览器前进后退都能恢复。
 */
export function useList({ onQueryChange }: UseListOptions = {}) {
  const [searchParams] = useSearchParams();
  const onQueryChangeRef = useRef(onQueryChange);
  onQueryChangeRef.current = onQueryChange;
  const notifyQueryChange = useCallback(() => onQueryChangeRef.current?.(), []);

  // 从地址栏恢复草稿：深链入口带 taskId / status 进来，读取放在初值里同步完成，
  // 避免先按空条件查一次再查第二次。
  const initialStatus = searchParams.get('status') ?? undefined;
  const initialBillingMode = searchParams.get('billingMode') ?? undefined;
  const initialModel = searchParams.get('model') ?? '';
  const initialUserEmail = searchParams.get('userEmail') ?? '';
  const initialTaskId = searchParams.get('taskId') ?? '';
  const initialFrom = searchParams.get('from') ?? '';
  const initialTo = searchParams.get('to') ?? '';

  const [status, setStatus] = useState<string | undefined>(initialStatus);
  const [billingMode, setBillingMode] = useState<string | undefined>(initialBillingMode);
  const [model, setModel] = useState(initialModel);
  const [userEmail, setUserEmail] = useState(initialUserEmail);
  const [taskId, setTaskId] = useState(initialTaskId);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);

  const fetcher = useCallback(
    (raw: Record<string, unknown>) =>
      adminBillingOrdersApi.list({
        page: numberValue(raw.page, 1),
        pageSize: numberValue(raw.pageSize, 20),
        status: stringValue(raw.status),
        billingMode: stringValue(raw.billingMode),
        model: stringValue(raw.model),
        userEmail: stringValue(raw.userEmail),
        taskId: stringValue(raw.taskId),
        from: stringValue(raw.from),
        to: stringValue(raw.to),
      }),
    [],
  );

  const { data, loading, error, params, setQuery, setPage, reload } =
    useAdminList<BillingOrderListResult>(fetcher, {
      ...(initialStatus ? { status: initialStatus } : {}),
      ...(initialBillingMode ? { billingMode: initialBillingMode } : {}),
      ...(initialModel ? { model: initialModel } : {}),
      ...(initialUserEmail ? { userEmail: initialUserEmail } : {}),
      ...(initialTaskId ? { taskId: initialTaskId } : {}),
      ...(initialFrom ? { from: initialFrom } : {}),
      ...(initialTo ? { to: initialTo } : {}),
    });

  useAdminUrlFilterSync({
    status: stringValue(params.status),
    billingMode: stringValue(params.billingMode),
    model: stringValue(params.model),
    userEmail: stringValue(params.userEmail),
    taskId: stringValue(params.taskId),
    from: stringValue(params.from),
    to: stringValue(params.to),
  });

  const applied: BillingFilterValues = {
    status: stringValue(params.status),
    billingMode: stringValue(params.billingMode),
    model: stringValue(params.model),
    userEmail: stringValue(params.userEmail),
    taskId: stringValue(params.taskId),
    from: stringValue(params.from),
    to: stringValue(params.to),
  };

  /** 按 `data` 记忆化：下游的勾选裁剪以行数组为依赖，每次渲染给新数组会让 effect 空跑。 */
  const rows = useMemo(() => data?.items ?? [], [data]);
  const draft: BillingFilterValues = {
    status,
    billingMode,
    model: model.trim() || undefined,
    userEmail: userEmail.trim() || undefined,
    taskId: taskId.trim() || undefined,
    from: from || undefined,
    to: to || undefined,
  };

  const queryOf = (values: BillingFilterValues) => ({
    status: values.status,
    billingMode: values.billingMode,
    model: values.model,
    userEmail: values.userEmail,
    taskId: values.taskId,
    from: values.from,
    to: values.to,
  });

  const applyFilters = () => {
    notifyQueryChange();
    setQuery(queryOf(draft));
  };

  const resetFilters = () => {
    setStatus(undefined);
    setBillingMode(undefined);
    setModel('');
    setUserEmail('');
    setTaskId('');
    setFrom('');
    setTo('');
    notifyQueryChange();
    setQuery({
      status: undefined,
      billingMode: undefined,
      model: undefined,
      userEmail: undefined,
      taskId: undefined,
      from: undefined,
      to: undefined,
    });
  };

  /** 应用保存视图：草稿与已生效查询一次性覆盖，避免两次 setState 读到旧值。 */
  const applyView = (next: BillingFilterValues) => {
    setStatus(next.status);
    setBillingMode(next.billingMode);
    setModel(next.model ?? '');
    setUserEmail(next.userEmail ?? '');
    setTaskId(next.taskId ?? '');
    setFrom(next.from ?? '');
    setTo(next.to ?? '');
    notifyQueryChange();
    setQuery(queryOf(next));
  };

  const setRange = (range: { from: string; to: string }) => {
    setFrom(range.from);
    setTo(range.to);
  };

  const clearKey = (key: keyof BillingFilterValues) => {
    if (key === 'status') setStatus(undefined);
    else if (key === 'billingMode') setBillingMode(undefined);
    else if (key === 'model') setModel('');
    else if (key === 'userEmail') setUserEmail('');
    else if (key === 'taskId') setTaskId('');
    else if (key === 'from') setFrom('');
    else if (key === 'to') setTo('');
    notifyQueryChange();
    setQuery({ [key]: undefined });
  };

  const statusLabel =
    applied.status === 'review'
      ? REVIEW_OPTION.label
      : applied.status
        ? (STATUS_LABELS[applied.status] ?? applied.status)
        : '';

  const chipCandidates: Array<AppliedFilter | null> = [
    applied.status
      ? { key: 'status', label: `状态：${statusLabel}`, onClear: () => clearKey('status') }
      : null,
    applied.billingMode
      ? {
          key: 'billingMode',
          label: `计费方式：${BILLING_MODE_LABELS[applied.billingMode] ?? applied.billingMode}`,
          onClear: () => clearKey('billingMode'),
        }
      : null,
    applied.model
      ? { key: 'model', label: `模型：${applied.model}`, onClear: () => clearKey('model') }
      : null,
    applied.userEmail
      ? {
          key: 'userEmail',
          label: `用户邮箱：${applied.userEmail}`,
          onClear: () => clearKey('userEmail'),
        }
      : null,
    applied.taskId
      ? { key: 'taskId', label: `任务：${applied.taskId}`, onClear: () => clearKey('taskId') }
      : null,
    applied.from
      ? { key: 'from', label: `开始：${applied.from}`, onClear: () => clearKey('from') }
      : null,
    applied.to
      ? { key: 'to', label: `结束：${applied.to}`, onClear: () => clearKey('to') }
      : null,
  ];
  const appliedChips = chipCandidates.filter((item): item is AppliedFilter => item !== null);

  return {
    status,
    setStatus,
    billingMode,
    setBillingMode,
    model,
    setModel,
    userEmail,
    setUserEmail,
    taskId,
    setTaskId,
    from,
    to,
    setRange,
    appliedFilters: applied,
    draftFilters: draft,
    appliedChips,
    data,
    rows,
    statusCounts: data?.statusCounts ?? {},
    loading,
    error,
    page: numberValue(params.page, 1),
    pageSize: numberValue(params.pageSize, 20),
    total: data?.total ?? 0,
    setQuery,
    setPage,
    reload,
    applyFilters,
    resetFilters,
    applyView,
  };
}
