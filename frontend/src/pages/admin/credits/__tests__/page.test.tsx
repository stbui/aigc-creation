import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminCreditsPage } from '../page';

const { reload, batch } = vi.hoisted(() => ({
  reload: vi.fn(),
  batch: vi.fn().mockResolvedValue({ succeeded: 1, failed: 0, items: [] }),
}));

vi.mock('../components', () => ({
  ActionButton: ({ children, ...props }: { children: React.ReactNode } & React.ComponentProps<'button'>) => (
    <button {...props}>{children}</button>
  ),
  AdminPage: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  BATCH_DELETE_CONFIRM: '删除',
  StatCards: () => null,
}));

vi.mock('../hooks', () => ({
  useAdmin: () => ({ can: () => true }),
  useToast: () => ({ success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }),
  useUnsavedGuard: () => undefined,
  useDiscardConfirm: (_dirty: boolean, onClose: () => void) => onClose,
}));

vi.mock('../api', () => ({
  adminCreditsApi: { list: vi.fn() },
  adminUsersApi: { batch },
}));

vi.mock('../BatchAdjustDrawer', () => ({ BatchAdjustDrawer: () => null }));
vi.mock('../CreditDetailDrawer', () => ({ CreditDetailDrawer: () => null }));
vi.mock('../FiltersView', () => ({ FiltersView: () => null }));
vi.mock('../useBatchDelete', () => ({
  useBatchDelete: () => ({
    targets: [{ userId: 'user-1', email: 'user-1@example.com', balance: 0 }],
    requestDelete: vi.fn(),
    cancel: vi.fn(),
  }),
}));
vi.mock('../useList', () => ({
  useList: () => ({
    rows: [],
    data: { total: 1, page: 1, pageSize: 20 },
    loading: false,
    error: null,
    reload,
    purging: false,
    pageSummary: { balance: 0, expiring: 0 },
    selected: ['user-1'],
    selectedRows: [{ userId: 'user-1', email: 'user-1@example.com', balance: 0 }],
    canDeleteUsers: true,
    me: { id: 'admin-1' },
    email: '',
    setEmail: vi.fn(),
    status: 'normal',
    setStatus: vi.fn(),
    appliedChips: [],
    hasFilter: false,
    applyQuery: vi.fn(),
    reset: vi.fn(),
    setSelected: vi.fn(),
    setPage: vi.fn(),
  }),
}));
vi.mock('../useWriteLock', () => ({
  useWriteLock: () => ({
    busy: false,
    run: async (action: () => Promise<unknown>, options: { then?: () => void }) => {
      await action();
      options.then?.();
      return true;
    },
  }),
}));
vi.mock('../ListView', () => ({
  ListView: ({ onConfirmDelete }: { onConfirmDelete: () => void }) => (
    <button type="button" onClick={onConfirmDelete}>
      confirm-delete
    </button>
  ),
}));

describe('AdminCreditsPage deletion refresh', () => {
  beforeEach(() => {
    reload.mockClear();
    batch.mockClear();
  });

  it('refreshes the credit list after batch注销 succeeds', async () => {
    render(<AdminCreditsPage />);

    screen.getByRole('button', { name: 'confirm-delete' }).click();

    await waitFor(() => expect(batch).toHaveBeenCalledWith(['user-1'], 'delete', '删除'));
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
  });
});
