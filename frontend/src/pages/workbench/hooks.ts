import { useEffect, useMemo } from 'react';
import { createStore, useStore } from 'zustand';

import { statsApi } from './api';
import type { StatsOverview } from '../../types/api';

/**
 * 工作台页面的 hooks —— 目录内文件的唯一 hooks 入口。
 *
 * 统计请求按登录会话隔离，各面板独立订阅。
 *
 * 约定: `workbench/` 下的文件不从 `src/context` 直接取 hook,
 * 一律经由本文件 —— 目录内新增通用 hook 时在这里补一行 re-export。
 */

/** 登录态: token 决定是否拉统计, openLogin 唤起登录弹窗 */
export { useAuth } from '../../context/AuthContext';
/** 积分余额（账号面板首格） */
export { useCredits } from '../../context/CreditsContext';

interface Overview {
  loading: boolean;
  error: boolean;
  stats: StatsOverview | null;
}

export function useOverview(token: string | null) {
  const overview = useMemo(() => {
    const store = createStore<Overview>(() => ({ loading: Boolean(token), error: false, stats: null }));
    let version = 0;
    async function load() {
      if (!token) return;
      const request = ++version;
      store.setState({ loading: true, error: false });
      try {
        const stats = await statsApi.overview();
        if (request === version) store.setState({ loading: false, stats });
      } catch {
        if (request === version) store.setState({ loading: false, error: true, stats: null });
      }
    }
    return { store, load, cancel: () => { version += 1; } };
  }, [token]);

  useEffect(() => {
    void overview.load();
    return overview.cancel;
  }, [overview]);
  return overview;
}

export type OverviewStore = ReturnType<typeof useOverview>['store'];
export { useStore };
