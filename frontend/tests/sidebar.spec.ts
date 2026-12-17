import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import { prepareGuestSession } from './support/guest-session';

/**
 * 左侧菜单复原回归。
 *
 * 线上实拍 2026-10-28 实测：176px 横排 / <1366px 100px 竖轨；分组全部默认展开，
 * 底部固定产品建议与联系客服。本地额外保留图生视频与数据看板两个真实入口。
 */

const UI = process.env.ADMIN_UI ?? 'http://localhost:5100';
const API = process.env.E2E_API ?? 'http://localhost:4100';
async function skipGuestPromo(page: Page) {
  await prepareGuestSession(page, { dismissPromo: true });
}

async function registerUser(request: APIRequestContext) {
  const email = `sidebar-e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@local.dev`;
  const res = await request.post(`${API}/api/v1/auth/register`, {
    data: { email, password: 'E2e@123456', name: '侧栏回归' },
  });
  expect(res.ok(), `注册测试账号失败: ${res.status()} ${await res.text()}`).toBeTruthy();
  return { email, token: (await res.json()).data.accessToken as string };
}

test.describe('左侧菜单复原', () => {
  test('1440 横排：几何、顺序、本地图标与底部入口与线上实拍一致', async ({ page }) => {
    await skipGuestPromo(page);
    await page.setViewportSize({ width: 1440, height: 1000 });

    const foreignRequests: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('线上实拍')) foreignRequests.push(request.url());
    });

    await page.goto(`${UI}/workbench`, { waitUntil: 'networkidle' });
    const aside = page.getByTestId('app-sidebar');
    await expect(aside).toBeVisible();

    const box = await aside.boundingBox();
    expect(box).not.toBeNull();
    expect(box?.width).toBe(176);
    expect(box?.height).toBe(944);
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(1000);

    const sections = aside.locator('div').first();
    const sectionsBox = await sections.boundingBox();
    expect(sectionsBox?.width).toBe(139);

    const firstItem = page.getByTestId('app-sidebar').getByRole('link').first();
    await expect(firstItem).toHaveCSS('width', '133px');
    await expect(firstItem).toHaveCSS('height', '36px');
    await expect(firstItem.getByTestId('app-sidebar-label')).toHaveCSS('font-size', '13px');
    await expect(firstItem).toHaveAttribute('aria-current', 'page');

    expect(
      await page.getByTestId('app-sidebar').locator('button[data-testid=app-sidebar-section-toggle]').allTextContents(),
    ).toEqual(['视频生成', '电商设计', '平面设计', '数据中心']);
    expect(
      await page
        .getByTestId('app-sidebar')
        .locator('[data-testid=app-sidebar-item] [data-testid=app-sidebar-label]')
        .allTextContents(),
    ).toEqual([
      '工作台',
      '我的作品',
      '自由创作',
      '图生视频',
      '商品主图',
      '商品详情',
      '爆款复刻',
      '多图融合',
      '商品SKU图',
      'AI 带货图文',
      '写真模板',
      '局部重绘',
      '一键抠图',
      '去除水印',
      '产品精修',
      '图片翻译',
      '智能扩图',
      '商品换色',
      '旋转角度',
      '数据看板',
      '素材库',
    ]);

    const iconSources = await page
      .getByTestId('app-sidebar').locator('span[data-testid=app-sidebar-icon] img')
      .evaluateAll((images) => images.map((image) => image.getAttribute('src')));
    // 21 个条目里 AI 带货图文、写真模板、数据看板走 lucide 图标，其余 18 个用本地 svg
    expect(iconSources.length).toBe(18);
    expect(iconSources.every((src) => src?.startsWith('/menu/'))).toBe(true);

    const suggestion = page.getByTestId('app-sidebar-suggestion');
    const service = page.getByTestId('app-sidebar-service');
    await expect(suggestion).toContainText('产品建议');
    await expect(suggestion).toHaveAttribute(
      'href',
      '/tickets?type=other&compose=1&subject=%E4%BA%A7%E5%93%81%E5%BB%BA%E8%AE%AE',
    );
    await expect(service).toContainText('联系客服');
    await expect(service).toHaveAttribute('href', '/tickets?type=consultation&compose=1');
    await expect(service).toBeInViewport();

    // 侧栏不挂任何 hover 浮层: 悬停后不得出现提示 / 预览图
    await page.getByTestId('app-sider-wrap').getByRole('link', { name: '商品主图' }).hover();
    await expect(page.locator('.rail-preview')).toHaveCount(0);
    await expect(page.getByTestId('app-sider-wrap').locator('[role="tooltip"]')).toHaveCount(0);

    expect(foreignRequests, '侧栏资源必须本地化，不得请求线上实拍').toEqual([]);
  });

  test('1280 竖轨：100px 轨迹、77×60 条目、12px 标签且无横向溢出', async ({ page }) => {
    await skipGuestPromo(page);
    await page.setViewportSize({ width: 1280, height: 1000 });
    await page.goto(`${UI}/workbench`, { waitUntil: 'networkidle' });

    const aside = page.getByTestId('app-sidebar');
    await expect(aside).toHaveCSS('width', '100px');
    await expect(aside).toHaveCSS('padding', '8px 8px 20px');

    const item = page.getByTestId('app-sidebar').getByRole('link').first();
    await expect(item).toHaveCSS('width', '77px');
    await expect(item).toHaveCSS('height', '60px');
    await expect(item).toHaveCSS('flex-direction', 'column');
    await expect(item.getByTestId('app-sidebar-label')).toHaveCSS('font-size', '12px');
    await expect(item.getByTestId('app-sidebar-label')).toHaveCSS('line-height', '14px');

    const toggle = page.getByTestId('app-sidebar').getByRole('button').first();
    await expect(toggle).toHaveCSS('width', '77px');
    await expect(toggle).toHaveCSS('height', '24px');
    await expect(toggle).toHaveCSS('font-size', '12px');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
    ).toBe(false);
  });

  test('断点精确落在 1365 / 1366', async ({ page }) => {
    await skipGuestPromo(page);
    await page.setViewportSize({ width: 1365, height: 900 });
    await page.goto(`${UI}/workbench`, { waitUntil: 'networkidle' });
    await expect(page.getByTestId('app-sidebar')).toHaveCSS(
      'width',
      '100px',
    );

    await page.setViewportSize({ width: 1367, height: 900 });
    await expect(page.getByTestId('app-sidebar')).toHaveCSS(
      'width',
      '176px',
    );
  });

  test('分组可折叠并恢复，aria-controls 指向唯一面板', async ({ page }) => {
    await skipGuestPromo(page);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`${UI}/workbench`, { waitUntil: 'networkidle' });

    const toggle = page.getByTestId('app-sider-wrap').getByRole('button', { name: '平面设计' });
    const section = toggle.locator('xpath=..');
    const panelId = await toggle.getAttribute('aria-controls');
    expect(panelId).toBeTruthy();
    await expect(section.locator('[data-testid=app-sidebar-list]')).toHaveCount(1);
    await expect(page.locator(`[id="${panelId}"]`)).toHaveCount(1);

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(section.locator('[data-testid=app-sidebar-list]')).toHaveCount(0);

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(section.locator('[data-testid=app-sidebar-item]')).toHaveCount(8);
  });

  test('底部入口进入真实工单表单，并预填产品建议 / 咨询类型', async ({ page, request }) => {
    const { token, email } = await registerUser(request);
    await page.goto(`${UI}/workbench`);
    await page.evaluate(
      ([value, userEmail]) => {
        localStorage.setItem('huojue_token', value as string);
        localStorage.setItem('huojue_email', userEmail as string);
      },
      [token, email],
    );
    await page.reload({ waitUntil: 'networkidle' });

    await page.getByTestId('app-sidebar-suggestion').click();
    await expect(page).toHaveURL(/\/tickets$/);
    await expect(page.getByRole('heading', { name: '新建工单' })).toBeVisible();
    await expect(page.getByLabel('标题')).toHaveValue('产品建议');
    const type = page.getByRole('combobox', { name: '问题类型' });
    await expect(type).toBeVisible();
    await expect(type).toContainText('其他');

    await page.getByTestId('app-sidebar-service').click();
    await expect(type).toBeVisible();
    await expect(type).toContainText('咨询');
  });

  test('390 移动抽屉保留完整分组与真实入口，无横向溢出', async ({ page }) => {
    await skipGuestPromo(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${UI}/workbench`, { waitUntil: 'networkidle' });

    await page.getByRole('button', { name: '打开导航菜单' }).click();
    const drawer = page.locator('[data-slot=sheet-content]');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('button', { name: /视频生成|电商设计|平面设计|数据中心/ })).toHaveCount(4);
    await expect(drawer.locator('[data-testid=app-sidebar-item]')).toHaveCount(21);
    await expect(drawer.getByText('视频生成', { exact: true })).toBeVisible();
    await expect(drawer.getByText('图生视频', { exact: true })).toBeVisible();
    await expect(drawer.getByText('产品建议', { exact: true })).toBeAttached();
    await expect(drawer.getByText('联系客服', { exact: true })).toBeAttached();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
    ).toBe(false);
  });
});
