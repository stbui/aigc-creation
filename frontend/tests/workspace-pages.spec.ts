import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import { prepareGuestSession } from './support/guest-session';

/**
 * 工作台 / 我的作品 / 素材库复原回归。
 *
 * 这一组用例守的是三页的**公开入口与游客语义**：
 *   - 工作台展示全站工具目录（全部可见能力 + source-tools，按分组图文列表），游客不请求统计接口；
 *   - 我的作品游客直接看到筛选器与空态，不出现登录墙；
 *   - 素材库 `/asset-library` 与 `/library` 都能直达，游客不请求私有素材接口；
 *   - 390 下三页无横向溢出。
 *
 * 断言基于 DOM 语义与网络请求，不做截图比对，避免字体/抗锯齿差异造成误报。
 */

const UI = process.env.ADMIN_UI ?? 'http://localhost:5100';
const API = process.env.E2E_API ?? 'http://localhost:4100';

/** 工作台工具目录必须包含的能力与 source-tools 代表项（全量目录的一部分）。 */
const WORKBENCH_TITLES = [
  '商品主图',
  '商品详情图',
  '爆款复刻',
  '自由创作',
  '局部重绘',
  '一键抠图',
  'AI 带货图文',
  '写真模板',
  '真人图试衣',
  '证件照制作',
  'AI 万能改图',
];

const GUEST_PROMO_DISMISS_KEY = 'huojue-guest-promo-dismissed-v1';

function trackApi(page: Page, path: string | string[]) {
  const paths = Array.isArray(path) ? path : [path];
  let count = 0;
  page.on('request', (request) => {
    if (paths.includes(new URL(request.url()).pathname)) count += 1;
  });
  return () => count;
}

/** 让非营销弹层用例跳过游客福利，避免遮罩挡住后续点击。 */
async function skipGuestPromo(page: Page) {
  await prepareGuestSession(page, { dismissPromo: true });
}

async function mockPopup(
  page: Page,
  campaign: null | {
    title: string;
    body: string;
    ctaText: string;
    ctaUrl: string;
    durationMs: number;
  },
) {
  const serverNow = Date.now();
  await page.route('**/api/v1/marketing/popup', async (route) => {
    const data = campaign
      ? {
          id: 'e2e-popup',
          title: campaign.title,
          body: campaign.body,
          ctaText: campaign.ctaText,
          ctaUrl: campaign.ctaUrl,
          startAt: new Date(serverNow - 60_000).toISOString(),
          endAt: new Date(serverNow + campaign.durationMs).toISOString(),
          serverNow: new Date(serverNow).toISOString(),
        }
      : null;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ code: 0, data, message: '' }),
    });
  });
}

async function gotoAsAuthed(page: Page, path: string, token: string, email: string) {
  await page.goto(`${UI}${path}`);
  await page.evaluate(
    ([t, e]) => {
      localStorage.setItem('huojue_token', t as string);
      localStorage.setItem('huojue_email', e as string);
    },
    [token, email],
  );
  await page.reload({ waitUntil: 'domcontentloaded' });
}

async function registerUser(request: APIRequestContext) {
  const email = `workspace-e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@local.dev`;
  const res = await request.post(`${API}/api/v1/auth/register`, {
    data: { email, password: 'E2e@123456', name: '工作台回归' },
  });
  expect(res.ok(), `注册测试账号失败: ${res.status()} ${await res.text()}`).toBeTruthy();
  return { email, token: (await res.json()).data.accessToken as string };
}

test.describe('工作台复原', () => {
  test('游客态展示全站工具目录、含能力与 source-tools、不请求统计接口，卡片可进入工具页', async ({ page }) => {
    await skipGuestPromo(page);
    const statsRequests = trackApi(page, '/api/v1/stats/overview');
    await page.goto(`${UI}/workbench`);

    const cards = page.getByTestId('workbench-tool-card');
    // 分组齐全：3 个后端能力组 + 3 个 source-tools 组
    await expect(page.getByTestId('workbench-tool-group')).toHaveCount(6);
    const titles = await page.getByTestId('workbench-tool-title').allTextContents();
    expect(titles).toEqual(expect.arrayContaining(WORKBENCH_TITLES));
    await expect(cards.filter({ hasText: '一键代言图' }).first()).toBeVisible();
    await expect(page.getByTestId('workbench-login-prompt')).toHaveCount(3);
    await expect(page.getByTestId('workbench-login-prompt').getByRole('button').first()).toContainText('登录查看');

    await page.waitForTimeout(500);
    expect(statsRequests(), '游客不得请求私有统计接口').toBe(0);

    await cards.first().click();
    await expect(page).toHaveURL(/\/product-kit$/);
  });

  test('登录态加载真实账号面板与 6 格数据看板', async ({ page, request }) => {
    const { token, email } = await registerUser(request);
    await gotoAsAuthed(page, '/workbench', token, email);

    await expect(page.getByTestId('workbench-login-prompt')).toHaveCount(0);
    await expect(page.getByTestId('workbench-account-metrics')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.getByTestId('workbench-dashboard-stats').locator(':scope > div')).toHaveCount(6);
  });
});

test.describe('我的作品复原', () => {
  test('游客态直接显示筛选器与空态，不请求任务接口', async ({ page }) => {
    await skipGuestPromo(page);
    // 作品页取的是分页接口 `/tasks/page`；旧的整量列表 `/tasks` 同样不许发。
    // 两个都盯着，任一路径被调用都会让断言失败。
    const taskRequests = trackApi(page, ['/api/v1/tasks', '/api/v1/tasks/page']);
    await page.goto(`${UI}/works`);

    await expect(page.getByTestId('works-heading').locator('h1')).toHaveText('我的作品');
    await expect(page.getByTestId('works-toolbar')).toBeVisible();
    await expect(page.getByTestId('works-filter-trigger')).toHaveCount(4);
    await expect(page.getByTestId('works-empty')).toBeVisible();
    await expect(page.getByTestId('works-empty').locator('svg')).toHaveCount(1);
    await expect(page.getByTestId('works-empty').locator('h2')).toHaveText('登录后查看你的作品');
    await expect(page.getByTestId('works-empty').getByRole('button')).toHaveText('登录/注册');

    await page.waitForTimeout(500);
    expect(taskRequests(), '游客不得请求私有作品接口').toBe(0);

    await page.getByRole('tab', { name: '视频作品' }).click();
    await expect(page.getByTestId('works-empty').locator('h2')).toHaveText('登录后查看你的作品');
    await expect(page.getByTestId('works-empty').getByRole('button')).toHaveText('登录/注册');

    await page.getByTestId('works-filter-trigger').first().click();
    await expect(page.getByTestId('works-business-popover')).toBeVisible();
  });

  test('登录态空账号显示真实空态，不出现 401 文案', async ({ page, request }) => {
    const { token, email } = await registerUser(request);
    await gotoAsAuthed(page, '/works', token, email);

    await expect(page.getByTestId('works-empty')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.getByText('作品列表加载失败')).toHaveCount(0);
  });
});

test.describe('素材库复原', () => {
  for (const path of ['/asset-library', '/library'] as const) {
    test(`游客态 ${path} 直达、显示官方空态、隐藏私有操作区`, async ({ page }) => {
      await skipGuestPromo(page);
      const assetRequests = trackApi(page, '/api/v1/assets');
      await page.goto(`${UI}${path}`);

      await expect(page.getByRole('heading', { name: '素材库' })).toBeVisible();
      await expect(page.getByText('登录后管理素材')).toBeVisible();
      await expect(page.locator('img[src="/asset-library/empty.svg"]')).toBeVisible();
      await expect(page.getByLabel('来源筛选')).toHaveCount(0);
      await expect(page.getByText('分组方式')).toHaveCount(0);
      await expect(
        page
          .locator('[data-testid="app-sidebar-item"][aria-current="page"]')
          .filter({ hasText: '素材库' }),
      ).toHaveCount(1);

      await page.waitForTimeout(500);
      expect(assetRequests(), '游客不得请求私有素材接口').toBe(0);
    });
  }
});

test.describe('三页移动端复原', () => {
  test('390 下无横向溢出，工作台单列，页面间距与线上实拍一致', async ({ page }) => {
    await skipGuestPromo(page);
    await page.setViewportSize({ width: 390, height: 844 });
    const routes = [
      ['/workbench', '[data-testid="workbench-content"]'],
      ['/works', '[data-testid="works-page"]'],
      ['/library', '.asset-library-page'],
    ] as const;

    for (const [path, ready] of routes) {
      await page.goto(`${UI}${path}`);
      await expect(page.locator(ready)).toBeVisible({ timeout: 10000 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `${path} 不应出现横向溢出`).toBe(false);
    }

    await page.goto(`${UI}/workbench`);
    await expect(page.getByTestId('workbench-tool-card').first()).toBeVisible();
    const columns = await page
      .getByTestId('workbench-tool-grid')
      .first()
      .evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length);
    expect(columns).toBe(1);

    // 线上实拍 390：数据面板 252 高（220 登录引导 + 上下各 16 padding），不再沿用桌面 min-height 268。
    const panelHeights = await page
      .locator(
        '[data-testid="workbench-panel-account"], [data-testid="workbench-panel-recent"], [data-testid="workbench-panel-dashboard"]',
      )
      .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().height));
    expect(panelHeights).toEqual([252, 252, 252]);

    await page.goto(`${UI}/works`);
    await expect(page.getByTestId('works-page')).toBeVisible({
      timeout: 10000,
    });
    const worksLayout = await page.evaluate(() => {
      const rect = (selector: string) => {
        const element = document.querySelector(selector);
        if (!element) return null;
        const box = element.getBoundingClientRect();
        return { x: box.x, width: box.width, height: box.height };
      };
      return {
        page: rect('[data-testid="works-page"]'),
        title: rect('[data-testid="works-heading"] h1'),
        toolbar: rect('[data-testid="works-toolbar"]'),
        trigger: rect('[data-testid="works-filter-trigger"]'),
        download: rect('[data-testid="works-download"]'),
      };
    });
    expect(worksLayout.page?.height).toBe(780);
    expect(worksLayout.title?.x).toBe(10);
    expect(worksLayout.title?.height).toBe(32);
    expect(worksLayout.toolbar?.width).toBe(370);
    expect(worksLayout.trigger?.width).toBe(165);
    expect(worksLayout.download?.width).toBe(340);
  });
});

test.describe('游客新人福利弹层', () => {
  test('复制线上实拍 500×427 构图，展示 DB 活动倒计时与真实权益', async ({ page }) => {
    await prepareGuestSession(page);
    await mockPopup(page, {
      title: '新人首单立减',
      body: '限时活动, 数量有限',
      ctaText: '去使用',
      ctaUrl: '/packages',
      durationMs: 2 * 60 * 60 * 1000,
    });
    await page.goto(`${UI}/workbench`);

    const overlay = page.getByTestId('guest-promo-overlay');
    await expect(overlay).toBeVisible({ timeout: 9000 });
    await expect(page.getByTestId('guest-promo-title')).toHaveText('新人首单立减');
    await expect(page.getByTestId('guest-promo-countdown')).toContainText('距结束');
    await expect(
      page.getByTestId('guest-promo-countdown').locator(':scope > span:not(:first-child)'),
    ).toHaveCount(3);
    await expect(page.getByTestId('guest-promo-benefits').locator('li')).toHaveText([
      '一键抠图免费',
      '一键去水印免费',
      '作品云端保存',
      '素材统一管理',
    ]);
    await expect(page.getByTestId('guest-promo-claim')).toHaveText('去使用');

    const bodyText = await page.getByTestId('guest-promo-dialog').innerText();
    expect(bodyText).not.toContain('100积分');
    expect(bodyText).not.toContain('送50次');
    expect(bodyText).not.toContain('立即领取');

    await page.waitForTimeout(300);
    const box = await page.getByTestId('guest-promo-dialog').boundingBox();
    expect(box?.width).toBeCloseTo(500, 0);
    expect(box?.height).toBeCloseTo(427, 0);
  });

  test('关闭后持久化，刷新不再出现', async ({ page }) => {
    await prepareGuestSession(page);
    await mockPopup(page, null);
    await page.goto(`${UI}/workbench`);

    const overlay = page.getByTestId('guest-promo-overlay');
    await expect(overlay).toBeVisible({ timeout: 9000 });
    await page.getByRole('button', { name: '关闭新人福利' }).click();
    await expect(overlay).toHaveCount(0);
    expect(await page.evaluate((key) => localStorage.getItem(key), GUEST_PROMO_DISMISS_KEY)).toBe(
      '1',
    );

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1600);
    await expect(page.getByTestId('guest-promo-overlay')).toHaveCount(0);
  });

  test('登录用户不出现游客福利', async ({ page, request }) => {
    const { token, email } = await registerUser(request);
    await gotoAsAuthed(page, '/workbench', token, email);
    await page.waitForTimeout(1600);
    await expect(page.getByTestId('guest-promo-overlay')).toHaveCount(0);
  });

  test('无 DB 活动时使用真实免费能力入口，390 不溢出', async ({ page }) => {
    await prepareGuestSession(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await mockPopup(page, null);
    await page.goto(`${UI}/workbench`);

    const overlay = page.getByTestId('guest-promo-overlay');
    await expect(overlay).toBeVisible({ timeout: 9000 });
    await expect(page.getByTestId('guest-promo-title')).toHaveText('新用户创作礼');
    await expect(page.getByTestId('guest-promo-countdown')).toHaveCount(0);
    await expect(page.getByTestId('guest-promo-note')).toHaveText('真实权益 · 登录即用');
    await expect(page.getByTestId('guest-promo-claim')).toHaveText('免费体验');

    const layout = await page.evaluate(() => {
      const close = document.querySelector('[data-testid=guest-promo-close]')?.getBoundingClientRect();
      const dialog = document.querySelector('[data-testid=guest-promo-dialog]')?.getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        dialogLeft: dialog?.left,
        dialogRight: dialog?.right,
        closeTop: close?.top,
        closeRight: close?.right,
      };
    });
    expect(layout.overflow).toBe(false);
    expect(layout.dialogLeft).toBeGreaterThanOrEqual(0);
    expect(layout.dialogRight).toBeLessThanOrEqual(390);
    expect(layout.closeTop).toBeGreaterThanOrEqual(0);
    expect(layout.closeRight).toBeLessThanOrEqual(390);

    await page.getByTestId('guest-promo-claim').click();
    await expect(page).toHaveURL(/\/background-remove$/);
    await expect(page.getByTestId('guest-promo-overlay')).toHaveCount(0);
  });

  test('用户开始操作后不自动打断当前任务', async ({ page }) => {
    await prepareGuestSession(page);
    await mockPopup(page, {
      title: '新人首单立减',
      body: '限时活动',
      ctaText: '去使用',
      ctaUrl: '/packages',
      durationMs: 60 * 60 * 1000,
    });
    await page.goto(`${UI}/workbench`);
    await page.getByTestId('workbench-tool-card').first().waitFor();

    // 键盘/指针/滚轮任一真实操作都应取消本次自动弹出，促销条仍保留入口。
    await page.keyboard.press('Tab');
    await page.waitForTimeout(6500);
    await expect(page.getByTestId('guest-promo-overlay')).toHaveCount(0);
  });
});
