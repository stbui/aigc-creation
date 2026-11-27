import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '../components';

const adminValue = {
  can: () => true,
  canAny: () => true,
  isHighRisk: () => false,
  refresh: () => {},
  me: null,
  loading: false,
  error: null,
  errorStatus: null,
};

vi.mock('~/context/AdminContext', () => ({
  AdminProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAdmin: () => adminValue,
}));

vi.mock('../api', () => ({
  adminTasksApi: {
    list: vi.fn().mockResolvedValue({
      result: { items: [], total: 0, page: 1, pageSize: 20 },
      congestion: { queued: 0, running: 0, failedLastHour: 0, runningThreshold: 50 },
      capabilities: [],
      failureGroups: [],
    }),
  },
}));

import { AdminTasksPage } from '../page';

describe('AdminTasksPage', () => {
  it('只渲染生成任务内容', () => {
    render(
      <MemoryRouter initialEntries={['/admin/tasks']}>
        <ToastProvider>
          <AdminTasksPage />
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText('任务监控')).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });
});
