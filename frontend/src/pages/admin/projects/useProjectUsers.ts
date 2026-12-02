import { useEffect, useState } from 'react';
import { adminUsersApi } from './api';
import type { AdminProject, AdminUserListResult } from './types';

type UserRow = AdminUserListResult['items'][number];

export function useProjectUsers(open: boolean, editing: AdminProject | null, keyword: string) {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || editing) {
      setUsers([]);
      setLoading(false);
      setError(null);
      return;
    }

    let alive = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      void adminUsersApi
        .list({
          keyword: keyword.trim() || undefined,
          status: 'active',
          page: 1,
          pageSize: 100,
        })
        .then((result) => {
          if (alive) setUsers(result.items);
        })
        .catch((caught: unknown) => {
          if (!alive) return;
          setUsers([]);
          setError(caught instanceof Error ? caught.message : '用户列表加载失败');
        })
        .finally(() => {
          if (alive) setLoading(false);
        });
    }, 200);

    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [editing, keyword, open]);

  return { users, loading, error };
}

export type { UserRow };
