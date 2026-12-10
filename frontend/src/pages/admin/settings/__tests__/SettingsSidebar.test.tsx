import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SETTINGS_SECTIONS } from '../constants';
import { SettingsSidebar } from '../SettingsSidebar';
import type { SectionStatsMap } from '../types';

const stats: SectionStatsMap = {
  brand: { total: 2, overridden: 0, dirty: 0 },
  system: { total: 8, overridden: 2, dirty: 0 },
  upload: { total: 2, overridden: 1, dirty: 1 },
  model: { total: 15, overridden: 0, dirty: 2 },
  generate: { total: 1, overridden: 0, dirty: 0 },
  backup: { total: 1, overridden: 0, dirty: 0 },
};

describe('SettingsSidebar', () => {
  it('展示分区配置数量、自定义与待保存角标', () => {
    render(
      <SettingsSidebar
        sections={SETTINGS_SECTIONS}
        stats={stats}
        query=""
        onQueryChange={vi.fn()}
        activeKey="upload"
        onNavigate={vi.fn()}
        editable
        totalDirty={3}
        totalOverridden={3}
      />,
    );

    const upload = screen.getByRole('button', { name: /上传限制/ });
    expect(upload.getAttribute('aria-current')).toBe('true');
    expect(screen.getByRole('button', { name: /模型运行/ }).textContent).toContain('2');
    expect(screen.getByRole('button', { name: /系统运行/ }).textContent).toContain('2');
  });

  it('输入检索词与点击分类都会交给页面处理', () => {
    const onQueryChange = vi.fn();
    const onNavigate = vi.fn();
    render(
      <SettingsSidebar
        sections={SETTINGS_SECTIONS}
        stats={stats}
        query=""
        onQueryChange={onQueryChange}
        activeKey="brand"
        onNavigate={onNavigate}
        editable={false}
        totalDirty={0}
        totalOverridden={0}
      />,
    );

    fireEvent.change(screen.getByRole('searchbox', { name: '搜索设置项' }), {
      target: { value: '超时' },
    });
    expect(onQueryChange).toHaveBeenCalledWith('超时');

    fireEvent.click(screen.getByRole('button', { name: /备份策略/ }));
    expect(onNavigate).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'backup' }),
    );
  });
});
