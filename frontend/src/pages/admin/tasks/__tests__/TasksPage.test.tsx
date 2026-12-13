import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '../components';
import { TestQueryProvider } from '~/test/TestQueryProvider';

const { listMock } = vi.hoisted(() => ({ listMock: vi.fn() }));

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
  getList: listMock,
}));

import { AdminTasksPage } from '../page';

listMock.mockResolvedValue({
  result: { items: [], total: 0, page: 1, pageSize: 20 },
  congestion: { queued: 0, running: 0, failedLastHour: 0, runningThreshold: 50 },
  capabilities: [],
  failureGroups: [],
});

describe('AdminTasksPage', () => {
  it('只渲染生成任务内容', () => {
    render(
      <TestQueryProvider>
        <MemoryRouter initialEntries={['/admin/tasks']}>
          <ToastProvider>
            <AdminTasksPage />
          </ToastProvider>
        </MemoryRouter>
      </TestQueryProvider>,
    );

    expect(screen.getByText('任务监控')).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });
});
