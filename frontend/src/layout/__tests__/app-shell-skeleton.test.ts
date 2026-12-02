import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { RF_CARD, RF_GRID, RF_ROOT } from '../../components/routeFallbackClasses';
import { SB_MOBILE_DRAWER } from '../appSidebarClasses';

const HERE = dirname(fileURLToPath(import.meta.url));
const LAYOUT_CSS = readFileSync(join(HERE, '..', 'AppLayout.css'), 'utf8');

describe('C 端基础页面骨架', () => {
  it('路由加载骨架在窄屏收敛为 2 列和 1 列', () => {
    expect(RF_GRID).toContain('max-[900px]:grid-cols-2');
    expect(RF_GRID).toContain('max-[640px]:grid-cols-1');
    expect(RF_GRID).toContain('max-[640px]:gap-3');
    expect(RF_CARD).toContain('max-[640px]:min-h-[120px]');
    expect(RF_ROOT).toContain('max-[640px]:px-3');
  });

  it('加载态高度跟随 chrome 和内容内边距，不使用固定 140px', () => {
    expect(LAYOUT_CSS).toContain('.app-content-state');
    expect(LAYOUT_CSS).toContain('var(--workspace-topbar-height, 64px)');
    expect(LAYOUT_CSS).toContain('var(--space-24)');
    expect(LAYOUT_CSS).toContain('var(--space-32)');
    expect(LAYOUT_CSS).not.toContain('min-height: calc(100vh - 140px)');
  });

  it('外壳只负责纵向滚动，横向溢出由局部组件处理', () => {
    expect(LAYOUT_CSS).toContain('overflow-x: clip;');
    expect(LAYOUT_CSS).toContain('overflow-y: auto;');
    expect(LAYOUT_CSS).not.toMatch(/\.app-content\s*\{[^}]*overflow:\s*auto;/s);
  });

  it('移动抽屉使用统一宽度并限制在窄视口内', () => {
    expect(SB_MOBILE_DRAWER).toContain('w-[280px]!');
    expect(SB_MOBILE_DRAWER).toContain('max-w-[calc(100vw-16px)]!');
  });
});
