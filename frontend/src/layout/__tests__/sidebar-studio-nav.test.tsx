import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { SideRail } from '../SideRail';
import { STUDIO_NAV_ITEMS, STUDIO_NAV_SECTION } from '../studioNav';
import { SOURCE_TOOL_GROUPS } from '../../pages/source-tools/constants';

/**
 * 003-009 前端一期：七个创作页的侧栏入口。
 *
 * 这七项还没注册进后端能力清单，入口由前端声明（`studioNav.ts`），所以这里
 * 既校验侧栏真实渲染，也校验路由已在 `App.tsx` 注册、不会点进 404。
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const APP_SOURCE = readFileSync(join(HERE, '..', '..', 'App.tsx'), 'utf8');

function renderRail(activePath: string) {
  return render(
    <MemoryRouter initialEntries={[activePath]}>
      <SideRail groups={[]} items={[]} activePath={activePath} />
    </MemoryRouter>,
  );
}

describe('侧栏 003-009 新创作入口', () => {
  it('分组标题与七个入口全部渲染为可点击链接', () => {
    renderRail('/workbench');

    expect(screen.getByText(STUDIO_NAV_SECTION)).toBeInTheDocument();
    expect(STUDIO_NAV_ITEMS).toHaveLength(7);
    for (const item of STUDIO_NAV_ITEMS) {
      const link = screen.getByRole('link', { name: new RegExp(item.label) });
      expect(link).toHaveAttribute('href', item.to);
    }
  });

  it('每个入口都在 App.tsx 注册了对应路由', () => {
    for (const item of STUDIO_NAV_ITEMS) {
      expect(APP_SOURCE).toContain(`path="${item.to}"`);
    }
  });

  it('当前页面对应的入口高亮', () => {
    renderRail('/ai-try-on');

    const active = screen.getByRole('link', { name: /AI 试戴/ });
    expect(active).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: /专属模特套拍/ })).not.toHaveAttribute('aria-current');
  });

  it('能力清单为空时入口仍然可见（不被能力过滤掉）', () => {
    renderRail('/workbench');

    const section = screen.getByTestId('app-sidebar-studio-section');
    expect(within(section).getAllByTestId('app-sidebar-item')).toHaveLength(7);
  });

  it('源工具按三个分组出现在左侧导航并链接到页面路由', () => {
    renderRail('/source-tools/ai-edit');

    for (const group of SOURCE_TOOL_GROUPS) {
      expect(screen.getByText(group.label)).toBeInTheDocument();
      for (const item of group.items) {
        expect(screen.getByRole('link', { name: new RegExp(item.name) })).toHaveAttribute('href', `/source-tools/${item.slug}`);
      }
    }
  });
});
