/**
 * 积分账本的 hook 入口 —— 目录内文件的唯一外部 hook 来源。
 *
 * 约定: `credits/` 下的文件不从 `src/admin-ui/providers` / `src/context` /
 * `src/hooks` 直接取 hook, 一律经由本文件。目录内新增外部 hook 引用时在
 * 这里补一行 re-export。
 *
 * 本文件自己的 `useCreditDetail` 只服务积分账本，与外部 hook 一起从这里出去。
 */

import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminCreditsApi } from './api';
import { CREDITS_QUERY_KEY } from './constants';
import type { AdminCreditLedgerRow, AdminCreditLotRow } from './types';
import { queryErrorMessage } from './utils';

export {
  useAdminDetailParam,
  useAdminUrlFilterSync,
} from '~/admin-ui/components/admin';
export { useToast } from '~/admin-ui/providers/ToastProvider';
export { useAdmin } from '../../../context/AdminContext';
export { useDiscardConfirm, useUnsavedGuard } from '~/admin-ui/components/admin';

/**
 * 单用户的批次 + 流水。
 *
 * 一次拉齐而不是分两次：只看流水看不出「这 30 分是从哪一批扣的」，分两次
 * 加载会让两块停留在不同时刻的数字上。同一用户在 `staleTime` 内重复打开
 * 复用上次结果，写操作失效 `CREDITS_QUERY_KEY` 时一并丢弃。
 */
export function useCreditDetail(userId: string) {
  const {
    data,
    isFetching,
    error: queryError,
    refetch,
  } = useQuery<[AdminCreditLotRow[], AdminCreditLedgerRow[]]>({
    queryKey: [CREDITS_QUERY_KEY, 'detail', userId],
    queryFn: () =>
      Promise.all([
        adminCreditsApi.lots(userId),
        adminCreditsApi.ledger(userId, {
          limit: 10,
        }),
      ]),
    staleTime: 30_000,
  });

  const reload = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return {
    data: data ?? null,
    loading: isFetching,
    error: queryErrorMessage(queryError, '资源加载失败，请稍后刷新'),
    reload,
  };
}
