import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import { prepareGuestSession } from './support/guest-session';

/**
 * 前台产品能力回归（2026-10-25）。
 *
 * 覆盖本次收口的四条真实契约:
 *   1. 运营下线的能力从顶导/侧栏/工作台/首页/站点地图一起消失；
 *   2. 仅「暂无通道」的能力保留入口，并在工作台标注「暂不可用」；
 *   3. 创作类只有 /free-creation 一个入口，提交能力固定为 free_create；
 *   4. 失败任务不进入「我的作品」；
 *   5. ToolShell 页面只拦截已登录用户的不可用提交，访客仍能触发登录流程。
 *
 * 全部通过 route 拦截构造运行态与生成响应，不调用真实模型。
 */

const UI = process.env.ADMIN_UI ?? 'http://localhost:5100';
const API = process.env.E2E_API ?? 'http://localhost:4100';
const E2E_EMAIL = process.env.E2E_USER_EMAIL ?? '';
const E2E_PASSWORD = process.env.E2E_USER_PASSWORD ?? '';

type Caps = {
  groups: Array<{ id: string; name: string; desc: string }>;
  items: Array<Record<string, any>>;
  workbenchIds: string[];
};

async function fetchCaps(request: APIRequestContext): Promise<Caps> {
  const res = await request.get(`${API}/api/v1/capabilities`);
  expect(res.ok(), `capabilities ${res.status()}`).toBeTruthy();
  return (await res.json()).data as Caps;
}

function patchRuntime(caps: Caps, id: string, patch: Record<string, unknown>) {
  const item = caps.items.find((c) => c.id === id);
  expect(item, `missing capability ${id}`).toBeTruthy();
  item!.runtime = { ...item!.runtime, ...patch };
}

async function mockCaps(page: Page, caps: Caps) {
  await page.route('**/api/v1/capabilities', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ code: 0, data: caps, message: '' }),
    }),
  );
}

function publicModel(capability: string, id: string, name: string) {
  const capabilitySpec = {
    version: 1,
    capability: 'image',
    inputs: {
      image: { min: 1, max: 4 },
      ...(capability === 'local_redraw' ? { mask: { min: 1, max: 1 } } : {}),
    },
  };
  return {
    id,
    code: id,
    name,
    icon: '',
    description: '',
    capability,
    sortOrder: 0,
    pricePolicy: 'fixed',
    pricingMode: 'fixed',
    displayPrice: 10,
    priceLabel: '10 积分',
    billingMode: 'per_image',
    unitPriceMicrocredits: 10_000_000,
    inputPriceMicrocredits: 0,
    outputPriceMicrocredits: 0,
    cachedPriceMicrocredits: 0,
    priceTiers: [],
    legacyModelIds: [],
    capabilitySpec,
    capabilityProfiles: [capabilitySpec],
    defaultOptions: {},
    available: true,
  };
}

async function mockModels(page: Page) {
  await page.route('**/api/v1/models*', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 0,
        data: {
          models: [
            publicModel('free_create', 'model-creative-e2e', '自由创作测试模型'),
            publicModel('local_redraw', 'model-redraw-e2e', '局部重绘测试模型'),
          ],
        },
        message: '',
      }),
    }),
  );
}

async function mockTaskList(page: Page, items: unknown[]) {
  await page.route(/\/api\/v1\/tasks(?:\/page)?(?:\?.*)?$/, (route) => {
    const isPaged = new URL(route.request().url()).pathname === '/api/v1/tasks/page';
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 0,
        data: isPaged ? { items, total: items.length, limit: 50, offset: 0 } : items,
        message: '',
      }),
    });
  });
}

async function register(request: APIRequestContext): Promise<{ token: string; email: string }> {
  // 本地开发档默认要求邮箱验证码；优先复用显式提供的测试账号，未提供时
  // 才走一次性注册（测试档 AUTH_EMAIL_VERIFICATION_BYPASS=true）。
  if (E2E_EMAIL && E2E_PASSWORD) {
    const res = await request.post(`${API}/api/v1/auth/login`, {
      data: { email: E2E_EMAIL, password: E2E_PASSWORD },
    });
    if (!res.ok()) throw new Error(`登录失败 ${res.status()}: ${await res.text()}`);
    return { token: (await res.json()).data.accessToken, email: E2E_EMAIL };
  }
  const email = `e2e-caps-${Date.now()}-${Math.floor(Math.random() * 1e6)}@local.dev`;
  // 多个用例共用同一测试实例时，注册接口的滑动窗口限流会正常触发。
  // 测试等待服务端给出的窗口，不绕过限流，也不把 429 误判成产品故障。
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const res = await request.post(`${API}/api/v1/auth/register`, {
      data: { email, password: 'E2e@123456', name: 'e2e-caps' },
    });
    const text = await res.text();
    if (res.ok()) return { token: JSON.parse(text).data.accessToken, email };
    const waitSeconds = Number(text.match(/请\s*(\d+)\s*秒后再试/)?.[1] ?? 0);
    if (res.status() !== 429 || attempt === 3) {
      expect(res.ok(), `register ${res.status()}: ${text}`).toBeTruthy();
    }
    await new Promise((resolve) => setTimeout(resolve, Math.max(waitSeconds, 1) * 1000 + 250));
  }
  throw new Error('unreachable');
}

async function authed(page: Page, path: string, token: string, email: string) {
  await page.goto(`${UI}${path}`);
  await page.evaluate(
    ([t, e]) => {
      localStorage.setItem('huojue_token', t as string);
      localStorage.setItem('huojue_email', e as string);
    },
    [token, email],
  );
  await page.reload();
}

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z7wAAAABJRU5ErkJggg==',
  'base64',
);

test.describe('能力可见性与运行态', () => {
  test('下线的能力全站隐藏；暂无通道的能力保留入口并标注', async ({ page, request }) => {
    await prepareGuestSession(page);
    const caps = await fetchCaps(request);
    patchRuntime(caps, 'matting', {
      enabled: false,
      effective: 'disabled',
      reason: '运营下线测试',
    });
    patchRuntime(caps, 'free_create', {
      enabled: true,
      remoteAvailable: false,
      localQuality: 'none',
      effective: 'unavailable',
      reason: '模型通道维护中，请稍后再试',
    });
    await mockCaps(page, caps);
    await mockModels(page);

    // 首页：下线条目消失（工具入口 + 案例页签 + 顶导共用同一份能力清单）
    await page.goto(`${UI}/`);
    await expect(page.getByText('一键抠图', { exact: true })).toHaveCount(0);
    // 首页只保留站内真实入口；下线能力的案例与导航项都应消失。
    await expect(page.locator('a[href="/free-creation"]').first()).toBeVisible();

    // 工作台：下线卡片消失，不可用卡片保留并给出标注
    await page.goto(`${UI}/workbench`);
    const cards = page.getByTestId('workbench-tool-card');
    await expect(cards.filter({ hasText: '一键抠图' })).toHaveCount(0);
    const creative = cards.filter({ hasText: '自由创作' });
    await expect(creative).toBeVisible();
    await expect(creative.getByText('暂不可用')).toBeVisible();

    // 侧栏：与顶导同一口径
    await expect(page.getByTestId('app-sidebar-label').filter({ hasText: '一键抠图' })).toHaveCount(0);
    await expect(page.getByTestId('app-sidebar-label').filter({ hasText: '自由创作' })).toBeVisible();

    // 站点地图：同样不再列出下线能力
    await page.goto(`${UI}/sitemap`);
    await expect(page.locator('a[href="/background-remove"]')).toHaveCount(0);
    await expect(page.locator('a[href="/free-creation"]')).toBeVisible();
  });

  test('自由创作唯一入口，提交 capability=free_create', async ({ page, request }) => {
    const { token, email } = await register(request);
    const caps = await fetchCaps(request);
    // 本机测试环境没有真实模型通道；该用例验证的是入口上下文与请求映射，
    // 显式注入可用运行态，避免把「无通道时禁用提交」的正确保护当成回归。
    patchRuntime(caps, 'free_create', {
      enabled: true,
      remoteAvailable: true,
      localQuality: 'none',
      effective: 'remote',
      reason: null,
    });
    await mockCaps(page, caps);
    await mockModels(page);

    let posted: any = null;
    await page.route('**/api/v1/generate', async (route) => {
      posted = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 0,
          data: { taskId: 'task-creative-e2e' },
          message: '',
        }),
      });
    });
    await page.route('**/api/v1/tasks/task-creative-e2e', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 0,
          data: {
            id: 'task-creative-e2e',
            projectId: 'p1',
            capability: 'free_create',
            status: 'succeeded',
            inputAssetIds: ['asset-1'],
            params: { prompt: '清晨窗边的木质桌面' },
            outputAsset: {
              id: 'asset-creative-result',
              sourceUrl: '/uploads/generated/result.png',
              signedUrl: null,
              width: 240,
              height: 160,
              format: 'image/png',
            },
          },
          message: '',
        }),
      }),
    );
    await page.route('**/uploads/**', (route) =>
      route.fulfill({ status: 200, contentType: 'image/png', body: PNG }),
    );
    await page.route('**/api/v1/assets/upload', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 0,
          data: {
            id: 'asset-1',
            projectId: 'p1',
            ownerId: 'u1',
            kind: 'original',
            sourceUrl: '/uploads/original/e2e.png',
            signedUrl: null,
            format: 'image/png',
            sizeBytes: 68,
            createdAt: new Date().toISOString(),
          },
          message: '',
        }),
      }),
    );

    await authed(page, '/workbench', token, email);
    await page.getByTestId('workbench-tool-card').filter({ hasText: '自由创作' }).click();
    await expect(page).toHaveURL(/\/free-creation$/);

    await page.getByLabel('创作提示词', { exact: true }).fill('清晨窗边的木质桌面');
    await expect(page.getByRole('button', { name: /立即生成/ })).toBeEnabled();
    await page.getByLabel('创作提示词', { exact: true }).fill('');

    await page
      .locator('input[type=file]')
      .setInputFiles({ name: 'e2e.png', mimeType: 'image/png', buffer: PNG });
    await expect(page.locator('img[alt="e2e.png"]')).toBeVisible();
    await page.getByLabel('创作提示词', { exact: true }).fill('清晨窗边的木质桌面');
    await page.getByRole('button', { name: /立即生成/ }).click();

    await expect.poll(() => posted?.capability).toBe('free_create');
    expect(posted.inputAssetIds).toEqual(['asset-1']);
    expect(posted.params.prompt).toBe('清晨窗边的木质桌面');

    const result = page
      .locator('[data-testid="fc-result-item"][data-state="loaded"]')
      .first();
    await expect(result.locator('[data-testid="fc-result-item-prompt"]')).toBeVisible({
      timeout: 15000,
    });

    // 右键菜单与查看器共用任务参数里的原始提示词，不重新调用模型改写。
    await result.click({ button: 'right' });
    const menu = page.getByTestId('image-context-menu');
    await expect(menu).toContainText('查看提示词');
    await menu.getByText('查看提示词', { exact: true }).click();
    const promptModal = page.locator('[data-testid="ui-app-dialog"]');
    await expect(promptModal).toContainText('生成提示词');
    await expect(promptModal).toContainText('清晨窗边的木质桌面');
    await promptModal.getByRole('button', { name: /关\s*闭/ }).click();

    await result.click();
    const viewer = page.getByRole('dialog', { name: '生成图预览' });
    await expect(viewer).toBeVisible();
    await viewer.getByRole('button', { name: '提示词' }).click();
    await expect(viewer.getByRole('region', { name: '生成提示词' })).toContainText(
      '清晨窗边的木质桌面',
    );

    // 窄屏 4 列时缩略图仅约 65px, 提示词标签必须收成图标态且留在图内,
    // 不能换行遮住大半张图。
    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileBadge = result.locator('[data-testid="fc-result-item-prompt"]');
    await expect(mobileBadge.locator('[data-testid="fc-result-item-prompt-text"]')).toBeHidden();
    const [thumbBox, badgeBox] = await Promise.all([
      result.boundingBox(),
      mobileBadge.boundingBox(),
    ]);
    expect(thumbBox).not.toBeNull();
    expect(badgeBox).not.toBeNull();
    expect(badgeBox!.width).toBeLessThanOrEqual(26);
    expect(badgeBox!.height).toBeLessThanOrEqual(24);
    expect(badgeBox!.x).toBeGreaterThanOrEqual(thumbBox!.x);
    expect(badgeBox!.y).toBeGreaterThanOrEqual(thumbBox!.y);
    expect(badgeBox!.x + badgeBox!.width).toBeLessThanOrEqual(thumbBox!.x + thumbBox!.width);
    expect(badgeBox!.y + badgeBox!.height).toBeLessThanOrEqual(thumbBox!.y + thumbBox!.height);
  });

  test('ToolShell：不可用时已登录用户被拦截，访客仍能触发登录', async ({ page, request }) => {
    const { token, email } = await register(request);
    const caps = await fetchCaps(request);
    patchRuntime(caps, 'local_redraw', {
      enabled: true,
      remoteAvailable: false,
      localQuality: 'none',
      effective: 'unavailable',
      reason: '图像编辑通道维护中',
    });
    await mockCaps(page, caps);

    await authed(page, '/local-redraw', token, email);
    const btn = page.getByTestId('tool-primary-button').first();
    // unavailable 时只置灰按钮，不再渲染提交区提示；内部线路信息也不得漏给用户。
    await expect(page.locator('.tool-submit-notice-error')).toHaveCount(0);
    await expect(page.getByText('图像编辑通道维护中')).toHaveCount(0);
    await expect(btn).toBeDisabled();

    // 访客：能力不可用不应成为第一道墙；先让访客完成本页必填校验，
    // 再通过上传动作触发登录。局部重绘要求涂抹区域与描述，空表单本就不能提交。
    await page.goto(`${UI}/local-redraw`);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(page.getByTestId('tool-primary-button').first()).toBeDisabled();
    await page
      .locator('input[type=file]')
      .setInputFiles({ name: 'guest.png', mimeType: 'image/png', buffer: PNG });
    await expect(page.locator('.login-modal')).toBeVisible({ timeout: 10000 });
  });
});

test.describe('工具上传约束', () => {
  test('GIF 与超过 10MB 的文件在选择阶段被拒，不发起上传', async ({ page }) => {
    await prepareGuestSession(page, { dismissPromo: true });
    let uploadRequests = 0;
    await page.route('**/api/v1/assets/upload', (route) => {
      uploadRequests += 1;
      return route.fulfill({ status: 500, body: 'must not be called' });
    });

    await page.goto(`${UI}/background-remove`);
    const input = page.locator('input[type=file]');
    await input.setInputFiles({
      name: 'animated.gif',
      mimeType: 'image/gif',
      buffer: Buffer.from('GIF89a'),
    });
    await expect(page.locator('[data-sonner-toast]').last()).toContainText(
      '请选择 PNG / JPG / WebP 格式的图片',
    );

    await input.setInputFiles({
      name: 'oversize.png',
      mimeType: 'image/png',
      buffer: Buffer.alloc(10 * 1024 * 1024 + 1),
    });
    await expect(page.locator('[data-sonner-toast]').last()).toContainText(/10MB/);
    expect(uploadRequests).toBe(0);
  });
});

test.describe('失败任务不进入我的作品', () => {
  test('分页接口混入失败或取消任务时作品页不渲染任何无产出卡', async ({ page }) => {
    const failed = {
      id: 'task-failed-e2e',
      projectId: 'project-e2e',
      capability: 'free_create',
      status: 'failed',
      inputAssetIds: ['asset-original'],
      params: { prompt: '原任务提示词', ratio: '4:3' },
      errorCode: '42204',
      creditCost: 10,
      createdAt: new Date().toISOString(),
    };

    const cancelled = {
      ...failed,
      id: 'task-cancelled-e2e',
      parentTaskId: 'task-failed-e2e',
      status: 'cancelled',
      errorCode: null,
    };

    // 即使旧后端或缓存响应仍混入失败/取消任务，作品页也不能把它们渲染成作品卡，
    // 尤其不能把已取消的子任务误显示成“生成中”。
    await mockTaskList(page, [failed, cancelled]);

    const taskPage = page.waitForResponse(
      (response) => new URL(response.url()).pathname === '/api/v1/tasks/page',
    );
    // 复用 admin-auth setup 写入的有效会话；本用例只校验作品页列表渲染，
    // 不依赖注册 / 邮箱验证码链路。
    await page.goto(`${UI}/works`);
    const response = await taskPage;
    expect(new URL(response.url()).searchParams.get('excludeFailed')).toBe('1');
    await expect(page.getByTestId('works-count-row')).toBeVisible();
    await expect(page.getByTestId('work-card')).toHaveCount(0);
    await expect(page.getByText('生成失败')).toHaveCount(0);
    await expect(page.getByText('生成中')).toHaveCount(0);
    await expect(page.getByTestId('works-empty')).toBeVisible();
  });
});

/**
 * 局部重绘的交互回归 (2026-10-25)。
 *
 * 画布是手写 PointerEvent + Canvas，单测覆盖不到「坐标换算、区域上限、
 * 参考图上传期间误提交」这类真实交互，故用浏览器跑一遍最短闭环：
 *   上传底图 → 涂抹 4 次（第 4 次应被拒）→ 填写描述 → 上传参考图
 *   → 上传中提交必须禁用 → 放行后提交 payload 带遮罩与逐标注参考图。
 */
const REDRAW_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAPAAAACgCAIAAAC9uXYyAAABxklEQVR4nO3SQQ3AIADAwDHVyEETijBBQtLcKeijY679QcX/OgBuMjQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUg4r2AMqWugFPwAAAABJRU5ErkJggg==',
  'base64',
);

test.describe('局部重绘画布', () => {
  test('空态盒模型与线上实拍一致，移动端滚动归内容容器', async ({ page, request }) => {
    const caps = await fetchCaps(request);
    await mockCaps(page, caps);

    const boxes = () =>
      page.evaluate(() => {
        const box = (selector: string) => {
          const rect = document.querySelector(selector)?.getBoundingClientRect();
          return rect
            ? {
                width: Math.round(rect.width),
                height: Math.round(rect.height),
              }
            : null;
        };
        return {
          documentHeight: document.documentElement.scrollHeight,
          viewportHeight: window.innerHeight,
          intro: box('[data-testid=redraw-intro]'),
          demo: box('[data-testid=redraw-intro-video]'),
          upload: box('[data-slot=image-upload-area]'),
        };
      });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${UI}/local-redraw`);
    // 全量套件下 Vite 首次按需编译较慢，默认 5s 会偶发误判；锚点存在与否是硬契约，等久一点不削弱断言。
    await expect(page.getByTestId('redraw-intro-video')).toBeVisible({ timeout: 15000 });
    const desktop = await boxes();
    expect(desktop.intro).toEqual({ width: 720, height: 612 });
    expect(desktop.demo).toEqual({ width: 480, height: 480 });
    expect(desktop.upload).toEqual({ width: 400, height: 160 });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await expect(page.getByTestId('redraw-intro-video')).toBeVisible();
    await expect(page.locator('.pk-mobile-upload-link')).toBeHidden();
    const mobile = await boxes();
    expect(mobile.documentHeight).toBe(mobile.viewportHeight);
    expect(mobile.intro).toEqual({ width: 350, height: 632 });
    expect(mobile.demo).toEqual({ width: 302, height: 480 });
    expect(mobile.upload).toEqual({ width: 318, height: 160 });
  });

  test('限制 3 个标注，参考图上传中禁用提交，提交带遮罩与逐标注参考图', async ({
    page,
    request,
  }) => {
    const { token, email } = await register(request);
    const caps = await fetchCaps(request);
    patchRuntime(caps, 'local_redraw', {
      enabled: true,
      remoteAvailable: true,
      localQuality: 'none',
      effective: 'remote',
      reason: null,
    });
    await mockCaps(page, caps);
    await mockModels(page);

    await page.route('**/api/v1/projects', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 0,
          data: [{ id: 'project-redraw-e2e', name: '测试项目' }],
          message: '',
        }),
      }),
    );
    // 历史列表走分页接口 `/tasks/page`（旧 `/tasks` 返回整量数组），两个都拦。
    await mockTaskList(page, []);
    await page.route('**/uploads/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'image/png',
        body: REDRAW_PNG,
      }),
    );

    let finishReferenceUpload: (() => Promise<void>) | null = null;
    await page.route('**/api/v1/assets/upload', async (route) => {
      const multipart = route.request().postDataBuffer()?.toString('latin1') ?? '';
      const asset = (id: string, filename: string) => ({
        code: 0,
        data: {
          id,
          projectId: 'project-redraw-e2e',
          ownerId: 'u1',
          kind: 'original',
          sourceUrl: `/uploads/original/${filename}`,
          signedUrl: null,
          format: 'image/png',
          sizeBytes: REDRAW_PNG.length,
          createdAt: new Date().toISOString(),
        },
        message: '',
      });

      if (multipart.includes('reference.png')) {
        await new Promise<void>((resolve) => {
          finishReferenceUpload = async () => {
            await route.fulfill({
              status: 200,
              contentType: 'application/json',
              body: JSON.stringify(asset('asset-reference', 'reference.png')),
            });
            resolve();
          };
        });
        return;
      }
      const isMask = multipart.includes('mask-');
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          isMask ? asset('asset-mask', 'mask.png') : asset('asset-original', 'photo.png'),
        ),
      });
    });

    let posted: any = null;
    await page.route('**/api/v1/generate', (route) => {
      posted = route.request().postDataJSON();
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 0,
          data: { taskId: 'task-redraw-e2e' },
          message: '',
        }),
      });
    });
    await page.route('**/api/v1/tasks/task-redraw-e2e', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 0,
          data: {
            id: 'task-redraw-e2e',
            projectId: 'project-redraw-e2e',
            capability: 'local_redraw',
            status: 'succeeded',
            inputAssetIds: ['asset-original'],
            params: {},
            outputAsset: {
              id: 'asset-result',
              sourceUrl: '/uploads/generated/result.png',
              signedUrl: null,
              width: 240,
              height: 160,
            },
          },
          message: '',
        }),
      }),
    );

    await authed(page, '/local-redraw', token, email);
    await page.locator('input[type=file]').first().setInputFiles({
      name: 'photo.png',
      mimeType: 'image/png',
      buffer: REDRAW_PNG,
    });

    const canvas = page.getByTestId('redraw-mask-overlay');
    await expect(canvas).toBeVisible();
    await page.waitForFunction(() => {
      /*
       * 遮罩画布由 SDK 在内部持有（不进 DOM），尺寸锚点改看原图：
       * 图片按原始像素加载完成后才能开始坐标换算。
       */
      const img = document.querySelector('[data-testid=redraw-image-frame] img') as HTMLImageElement | null;
      return Boolean(img && img.complete && img.naturalWidth === 240 && img.naturalHeight === 160);
    });

    await page.getByTestId('redraw-toolbar').getByRole('button', { name: '框选' }).click();
    const canvasBox = await canvas.boundingBox();
    expect(canvasBox).not.toBeNull();
    await page.mouse.move(
      canvasBox!.x + canvasBox!.width * 0.2,
      canvasBox!.y + canvasBox!.height * 0.2,
    );
    await page.mouse.down();
    await page.mouse.move(
      canvasBox!.x + canvasBox!.width * 0.5,
      canvasBox!.y + canvasBox!.height * 0.5,
      { steps: 5 },
    );
    await page.mouse.up();
    await expect(page.getByTestId(/^mask-handle-/)).toHaveCount(8);
    await page.getByTestId('redraw-canvas-footer').getByRole('button', { name: '清空' }).click();
    await expect(page.getByTestId(/^mask-handle-/)).toHaveCount(0);

    await page.getByTestId('redraw-toolbar').getByRole('button', { name: '涂抹' }).click();

    const draw = async (y: number) => {
      const box = await canvas.boundingBox();
      expect(box).not.toBeNull();
      await page.mouse.move(box!.x + box!.width * 0.2, box!.y + box!.height * y);
      await page.mouse.down();
      await page.mouse.move(box!.x + box!.width * 0.55, box!.y + box!.height * y, { steps: 5 });
      await page.mouse.up();
    };

    for (const y of [0.25, 0.4, 0.55, 0.7]) await draw(y);
    // 第 4 笔必须被拒绝，否则遮罩里会出现一条没有描述的区域。
    await expect(page.getByTestId('redraw-prompt')).toHaveCount(3);

    const submit = page.getByTestId('tool-primary-button').first();
    const promptFields = page.getByTestId('redraw-prompt').locator('textarea');
    await promptFields.nth(0).fill('把这里改成哑光材质');
    await expect(submit).toBeDisabled();
    await promptFields.nth(1).fill('把这里改成金属材质');
    await promptFields.nth(2).fill('把这里改成磨砂玻璃');
    await expect(submit).toBeEnabled();

    await page.getByTestId('redraw-prompt').first().locator('input[type=file]').setInputFiles({
      name: 'reference.png',
      mimeType: 'image/png',
      buffer: REDRAW_PNG,
    });
    await expect(page.getByText('上传中…')).toBeVisible();
    await expect(submit).toBeDisabled();

    await expect.poll(() => Boolean(finishReferenceUpload)).toBe(true);
    await finishReferenceUpload!();
    await expect(page.getByAltText('标注1参考图')).toBeVisible();
    await expect(submit).toBeEnabled();

    // 线上实拍仅在非原比例时提交 imageRatio；选 4:3 后随任务参数透传。
    await page.getByRole('button', { name: /高级设置/ }).click();
    await page.getByTestId('tool-ratio-option').filter({ hasText: '4:3' }).click();

    await submit.click();
    await expect.poll(() => posted).not.toBeNull();
    const annotations = JSON.parse(posted.params.annotations);
    expect(annotations).toEqual([
      expect.objectContaining({
        annotationId: expect.any(String),
        label: '标注1',
        instruction: '把这里改成哑光材质',
        referenceAssetId: 'asset-reference',
        bounds: expect.objectContaining({
          x: expect.any(Number),
          y: expect.any(Number),
          width: expect.any(Number),
          height: expect.any(Number),
          sourceWidth: 240,
          sourceHeight: 160,
        }),
      }),
      expect.objectContaining({
        annotationId: expect.any(String),
        label: '标注2',
        instruction: '把这里改成金属材质',
        referenceAssetId: null,
        bounds: expect.objectContaining({ sourceWidth: 240, sourceHeight: 160 }),
      }),
      expect.objectContaining({
        annotationId: expect.any(String),
        label: '标注3',
        instruction: '把这里改成磨砂玻璃',
        referenceAssetId: null,
        bounds: expect.objectContaining({ sourceWidth: 240, sourceHeight: 160 }),
      }),
    ]);
    for (const annotation of annotations) {
      expect(annotation.bounds.width).toBeGreaterThan(0);
      expect(annotation.bounds.height).toBeGreaterThan(0);
      expect(annotation.bounds.x + annotation.bounds.width).toBeLessThanOrEqual(240);
      expect(annotation.bounds.y + annotation.bounds.height).toBeLessThanOrEqual(160);
    }
    expect(posted.params.modelGuideAssetId).toBe('asset-mask');
    expect(posted.params.maskAssetId).toBe('asset-mask');
    expect(posted.params.prompt).toBe(
      '标注1：把这里改成哑光材质；标注2：把这里改成金属材质；标注3：把这里改成磨砂玻璃',
    );
    expect(posted.params.imageRatio).toBe('4:3');
    expect(posted.params.strength).toBe(0.5);
    expect(posted.params.outputCount).toBe(1);
    expect(posted.inputAssetIds).toEqual(['asset-original']);
    await expect(page.getByTestId('redraw-result-stage')).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByTestId('redraw-result-stage').locator('img').first()).toBeVisible();
  });

  test('余额不足时提交 402：弹「积分不足」并保留画布，不进入生成态', async ({ page, request }) => {
    const { token, email } = await register(request);
    const caps = await fetchCaps(request);
    patchRuntime(caps, 'local_redraw', {
      enabled: true,
      remoteAvailable: true,
      localQuality: 'none',
      effective: 'remote',
      reason: null,
    });
    await mockCaps(page, caps);
    await mockModels(page);

    await page.route('**/api/v1/projects', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 0,
          data: [{ id: 'project-redraw-e2e', name: '测试项目' }],
          message: '',
        }),
      }),
    );
    // 历史列表走分页接口 `/tasks/page`（旧 `/tasks` 返回整量数组），两个都拦。
    await mockTaskList(page, []);
    await page.route('**/uploads/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'image/png',
        body: REDRAW_PNG,
      }),
    );
    await page.route('**/api/v1/assets/upload', (route) => {
      const multipart = route.request().postDataBuffer()?.toString('latin1') ?? '';
      const isMask = multipart.includes('mask-');
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 0,
          data: {
            id: isMask ? 'asset-mask' : 'asset-original',
            projectId: 'project-redraw-e2e',
            ownerId: 'u1',
            kind: 'original',
            sourceUrl: `/uploads/original/${isMask ? 'mask.png' : 'photo.png'}`,
            signedUrl: null,
            format: 'image/png',
            sizeBytes: REDRAW_PNG.length,
            createdAt: new Date().toISOString(),
          },
          message: '',
        }),
      });
    });

    // 后端余额不足的真实形态：HTTP 402 + 40002「积分不足: 需要 X, 可用 Y」。
    await page.route('**/api/v1/generate', (route) =>
      route.fulfill({
        status: 402,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 40002,
          data: null,
          message: '积分不足: 需要 10, 可用 0',
        }),
      }),
    );

    await authed(page, '/local-redraw', token, email);
    await page.locator('input[type=file]').first().setInputFiles({
      name: 'photo.png',
      mimeType: 'image/png',
      buffer: REDRAW_PNG,
    });
    const canvas = page.getByTestId('redraw-mask-overlay');
    await expect(canvas).toBeVisible();
    await page.waitForFunction(() => {
      /* 遮罩画布由 SDK 在内部持有，尺寸锚点看原图是否按原始像素加载完成。 */
      const img = document.querySelector('[data-testid=redraw-image-frame] img') as HTMLImageElement | null;
      return Boolean(img && img.complete && img.naturalWidth === 240 && img.naturalHeight === 160);
    });

    await page.getByTestId('redraw-toolbar').getByRole('button', { name: '涂抹' }).click();
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box!.x + box!.width * 0.2, box!.y + box!.height * 0.4);
    await page.mouse.down();
    await page.mouse.move(box!.x + box!.width * 0.6, box!.y + box!.height * 0.4, { steps: 5 });
    await page.mouse.up();
    await page.locator('textarea').first().fill('换成哑光材质');

    const submit = page.getByTestId('tool-primary-button').first();
    await expect(submit).toBeEnabled();
    await submit.click();

    const dialog = page.locator('[data-testid="ui-app-dialog"]');
    await expect(dialog).toContainText('积分不足');
    await expect(dialog).toContainText('需要 10, 可用 0');
    await expect(dialog.getByRole('button', { name: '去充值' })).toBeVisible();
    // 402 是确定性拒绝：不应显示「生成结果」，也不能把已画好的遮罩清掉。
    await expect(page.locator('[data-slot=tool-result-body]')).toHaveCount(0);
    await expect(canvas).toBeVisible();
    await dialog.getByRole('button', { name: '知道了' }).click();
    // 402 后必须仍能直接重试：遮罩与描述都还在，按钮回到可用态。
    await expect(page.locator('textarea').first()).toHaveValue('换成哑光材质');
    // 涂抹标注的容器本身没有尺寸，可见性看首个笔迹点。
    await expect(page.getByTestId('mask-mark').first().locator('i').first()).toBeVisible();
    await expect(submit).toBeEnabled();
  });
});
