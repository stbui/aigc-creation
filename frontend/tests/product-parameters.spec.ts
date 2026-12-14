import { test, expect, type APIRequestContext, type Page } from '@playwright/test';

/**
 * 8 个图片工具页的参数映射与成功结果烟测（2026-10-25）。
 *
 * 只拦截网络，不依赖真实模型：上传、提交、轮询均按后端公开契约构造。
 * 重点守住线上实拍字段（selectedColor / resolution / maskAssetId /
 * templateCode / targetLanguage / placement* / targetColor / azimuthDeg）
 * 确实进入 /generate 的 params，并让每个页面都能走到结果态。
 */

const UI = process.env.ADMIN_UI ?? 'http://localhost:5100';
const API = process.env.E2E_API ?? 'http://localhost:4100';
const TASK_ID = 'task-params-e2e';

type Caps = {
  items: Array<Record<string, any>>;
  [key: string]: unknown;
};

const SOURCE_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAPAAAACgCAIAAAC9uXYyAAABxklEQVR4nO3SQQ3AIADAwDHVyEETijBBQtLcKeijY679QcX/OgBuMjQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUgxNiqFJMTQphibF0KQYmhRDk2JoUg4r2AMqWugFPwAAAABJRU5ErkJggg==',
  'base64',
);

async function register(request: APIRequestContext): Promise<{ token: string; email: string }> {
  const email = `e2e-params-${Date.now()}-${Math.floor(Math.random() * 1e6)}@local.dev`;
  // 连续用例会触发注册限流。按服务端 Retry 窗口等待，避免把正常保护当成回归。
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const res = await request.post(`${API}/api/v1/auth/register`, {
      data: { email, password: 'E2e@123456', name: 'e2e-params' },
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

function testModel(capability: string) {
  const needsMask = capability === 'local_redraw' || capability === 'remove_watermark';
  const capabilitySpec = {
    version: 1,
    capability: 'image',
    inputs: {
      image: { min: 1, max: 4 },
      ...(needsMask ? { mask: { min: 1, max: 1 } } : {}),
    },
  };
  return {
    id: `model-${capability}-e2e`,
    code: `model-${capability}-e2e`,
    name: `${capability} 测试模型`,
    icon: '',
    description: '',
    capability,
    sortOrder: 0,
    pricePolicy: 'fixed',
    pricingMode: 'fixed',
    displayPrice: 5,
    priceLabel: '5 积分',
    billingMode: 'per_image',
    unitPriceMicrocredits: 5_000_000,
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

async function setup(page: Page, request: APIRequestContext, capability: string) {
  const { token, email } = await register(request);
  const capsRes = await request.get(`${API}/api/v1/capabilities`);
  expect(capsRes.ok()).toBeTruthy();
  const caps = (await capsRes.json()).data as Caps;
  const item = caps.items.find((entry) => entry.id === capability);
  expect(item, `missing capability ${capability}`).toBeTruthy();
  item!.runtime = {
    ...item!.runtime,
    enabled: true,
    effective: 'remote',
    remoteAvailable: true,
    reason: null,
  };

  await page.route('**/api/v1/capabilities', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ code: 0, data: caps, message: '' }),
    }),
  );
  await page.route('**/api/v1/models*', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 0,
        data: {
          models: [
            'matting',
            'remove_watermark',
            'enhance',
            'image_translate',
            'expand',
            'recolor',
            'rotate',
            'local_redraw',
          ].map(testModel),
        },
        message: '',
      }),
    }),
  );
  // 提交门禁读的是实时报价：目录里是本用例伪造的 modelKey，真实后端报价会
  // 报「所选模型不可用」，主按钮因此永久禁用。按 testModel 的单价回一份报价，
  // 让页面走完整的提交链路。
  await page.route('**/api/v1/models/quote', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 0,
        data: {
          quote: {
            capabilityId: 'e2e',
            modelKey: 'e2e',
            billingMode: 'per_image',
            quantity: 1,
            amountMicrocredits: 5_000_000,
            estimated: false,
            note: '',
          },
        },
        message: '',
      }),
    }),
  );
  await page.route('**/api/v1/projects', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ code: 0, data: [{ id: 'project-e2e', name: '参数测试' }], message: '' }),
    }),
  );
  // 历史列表走分页接口 `/tasks/page`（旧 `/tasks` 返回整量数组）。
  // 两个都拦，形状各自对上，避免漏拦时打到真实后端拿回真数据。
  await page.route(/\/api\/v1\/tasks(?:\/page)?(?:\?.*)?$/, (route) => {
    const isPaged = route.request().url().includes('/api/v1/tasks/page');
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 0,
        data: isPaged ? { items: [], total: 0, limit: 50, offset: 0 } : [],
        message: '',
      }),
    });
  });
  await page.route('**/uploads/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: SOURCE_PNG }),
  );
  await page.route('**/api/v1/assets/upload', async (route) => {
    const multipart = route.request().postDataBuffer()?.toString('latin1') ?? '';
    const isMask = /watermark-mask-|mask-/.test(multipart);
    const id = isMask ? 'asset-mask' : 'asset-original';
    const filename = isMask ? 'mask.png' : 'photo.png';
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 0,
        data: {
          id,
          projectId: 'project-e2e',
          ownerId: 'u1',
          kind: 'original',
          sourceUrl: `/uploads/original/${filename}`,
          signedUrl: null,
          format: 'image/png',
          sizeBytes: SOURCE_PNG.length,
          createdAt: new Date().toISOString(),
        },
        message: '',
      }),
    });
  });

  let posted: any = null;
  await page.route('**/api/v1/generate', (route) => {
    posted = route.request().postDataJSON();
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ code: 0, data: { taskId: TASK_ID }, message: '' }),
    });
  });
  await page.route(`**/api/v1/tasks/${TASK_ID}`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(succeededTask(capability)),
    }),
  );

  return { token, email, posted: () => posted };
}

function succeededTask(capability: string) {
  return {
    code: 0,
    data: {
      id: TASK_ID,
      projectId: 'project-e2e',
      capability,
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
  };
}

async function uploadAndWait(page: Page) {
  await page.locator('input[type=file]').first().setInputFiles({
    name: 'photo.png',
    mimeType: 'image/png',
    buffer: SOURCE_PNG,
  });
  // 修图系多数页面使用自绘预览，其余工具仍是缩略图网格。
  await expect(
    page
      .locator(
        '.source-row img, [data-testid=watermark-source-preview] img, .local-source-preview img, .background-source-preview img',
      )
      .first(),
  ).toBeVisible({ timeout: 15000 });
}

async function chooseRatio(page: Page, ratio: string) {
  await page.getByTestId('tool-settings-trigger').click();
  await page.getByTestId('tool-ratio-option').filter({ hasText: ratio }).click();
  await page.getByTestId('tool-settings-trigger').click();
}

async function chooseResolution(page: Page, resolution: string) {
  await page.getByTestId('tool-settings-trigger').click();
  await page.getByTestId('tool-resolution-option').filter({ hasText: resolution }).click();
  await page.getByTestId('tool-settings-trigger').click();
}

async function setRange(locator: ReturnType<Page['locator']>, value: number) {
  await locator.evaluate((element, next) => {
    const input = element as HTMLInputElement;
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setValue?.call(input, String(next));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

/** Radix Slider：Home 回到下界，PageUp 每次 +10 个 step，再从下界点按到目标值 */
async function setSlider(locator: ReturnType<Page['locator']>, keys: string[]) {
  await locator.focus();
  for (const key of keys) {
    await locator.press(key);
  }
}

type Size = [number, number];

const PRODUCT_SOURCE_DESKTOP: Record<string, Size> = {
  uploadCard: [428, 220],
  row: [396, 160],
  thumb: [160, 160],
  thumbImage: [158, 158],
  reupload: [88, 40],
  // 1440×900 外壳：产品页上下 padding 各 16px、栅格 gap 16px，结果栏 576×752。
  // 原图卡高 680，宽受结果栏约束（240×160 → 1.5 时本应 1020，max-w-full 收到 576）。
  resultPane: [576, 752],
  resultCard: [576, 680],
  resultImage: [576, 680],
  badge: [42, 26],
};

/** 旋转页首卡有 226px 的下限（页面类 `min-h-[226px]`），其余与产品系一致。 */
const PRODUCT_SOURCE_DESKTOP_ROTATE: Record<string, Size> = {
  ...PRODUCT_SOURCE_DESKTOP,
  uploadCard: [428, 226],
};

const PRODUCT_SOURCE_MOBILE: Record<string, Size> = {
  uploadCard: [370, 214],
  row: [310, 160],
  thumb: [160, 160],
  thumbImage: [158, 158],
  reupload: [88, 40],
  resultPane: [370, 720],
  // 窄屏卡片宽 334（页面左右各 18px），按原图 1.5 比例收高到 223。
  resultCard: [334, 223],
  resultImage: [334, 223],
  badge: [42, 26],
};

const PRODUCT_SOURCE_ROTATE_MOBILE: Record<string, Size> = {
  ...PRODUCT_SOURCE_MOBILE,
  uploadCard: [370, 226],
  row: [306, 160],
};

/** 换色页把窄屏结果栏压到 360 高，其余与产品系一致。 */
const PRODUCT_SOURCE_RECOLOR_MOBILE: Record<string, Size> = {
  ...PRODUCT_SOURCE_MOBILE,
  resultPane: [370, 360],
};
async function readProductSourceLayout(page: Page) {
  return page.evaluate(() => {
    const size = (selector: string): [number, number] | null => {
      const box = document.querySelector<HTMLElement>(selector)?.getBoundingClientRect();
      return box ? [Math.round(box.width), Math.round(box.height)] : null;
    };
    const card = document.querySelector<HTMLElement>(
      '[data-slot=tool-result-pane] .product-retouch-result-card',
    );
    const sourceImage = document.querySelector<HTMLImageElement>(
      '[data-slot=tool-result-pane] .product-retouch-result-card img',
    );
    return {
      uploadCard: size('[data-tool-workspace] [data-slot=section-card]'),
      row: size('[data-tool-workspace] .source-row'),
      thumb: size('[data-tool-workspace] .source-row > button'),
      thumbImage: size('[data-tool-workspace] .source-row > button img'),
      reupload: size('.source-row > div > button'),
      resultPane: size('[data-slot=tool-result-pane]'),
      resultCard: size('[data-slot=tool-result-pane] .product-retouch-result-card'),
      resultImage: size('[data-slot=tool-result-pane] .product-retouch-result-card img'),
      badge: size('[data-slot=tool-result-pane] .product-retouch-result-card span'),
      aspect: card ? Number(getComputedStyle(card).getPropertyValue('--result-card-aspect')) : null,
      imageAspect: sourceImage ? sourceImage.naturalWidth / sourceImage.naturalHeight : null,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
}

async function expectProductSourceLayout(page: Page, expected: Record<string, Size>) {
  await expect(page.locator('.source-row img').first()).toBeVisible({ timeout: 15000 });
  await expect(
    page.locator('[data-slot=tool-result-pane] .product-retouch-result-card img'),
  ).toBeVisible({ timeout: 15000 });
  await expect
    .poll(async () => {
      const layout = await readProductSourceLayout(page);
      return layout.aspect !== null && layout.imageAspect !== null
        ? Math.abs(layout.aspect - layout.imageAspect) < 0.001
        : false;
    })
    .toBe(true);

  const layout = await readProductSourceLayout(page);
  expect(layout).toMatchObject(expected);
  expect(layout.imageAspect).not.toBeNull();
  expect(layout.aspect).toBeCloseTo(layout.imageAspect!, 3);
  expect(layout.overflow).toBe(0);
}

async function waitForPosted(page: Page, getPosted: () => any) {
  await page.getByTestId('tool-primary-button').first().click();
  await expect.poll(getPosted, { timeout: 15000 }).not.toBeNull();
  return getPosted();
}

test.describe('8 个工具页参数与结果态', () => {
  test('抠图：selectedColor/customColor/customAlpha/ratio/resolution', async ({ page, request }) => {
    const env = await setup(page, request, 'matting');
    await authed(page, '/background-remove', env.token, env.email);
    await expect(page.getByRole('complementary').first()).toBeVisible({ timeout: 15000 });
    await expect(page.locator('[data-slot=tool-settings-chip]').first()).toHaveText('比例 原比例');
    await expect(page.getByTestId('tool-credit-label')).toHaveText('限时免费');
    await uploadAndWait(page);
    await expect(page.locator('.background-source-row')).toBeVisible();
    await expect(page.locator('.background-source-preview img')).toBeVisible();
    await expect(page.getByRole('button', { name: '重新上传' })).toBeVisible();
    const uploadPreview = await page.evaluate(() => {
      const thumb = document.querySelector<HTMLElement>('.background-source-preview');
      const preview = document.querySelector<HTMLElement>('.background-remove-source-preview');
      const img = preview?.querySelector<HTMLImageElement>('img');
      const thumbRect = thumb?.getBoundingClientRect();
      const previewRect = preview?.getBoundingClientRect();
      return {
        thumb: thumbRect ? [Math.round(thumbRect.width), Math.round(thumbRect.height)] : null,
        previewRatio: previewRect ? +(previewRect.width / previewRect.height).toFixed(3) : null,
        imageRatio: img ? +(img.naturalWidth / img.naturalHeight).toFixed(3) : null,
        previewBackground: preview ? getComputedStyle(preview).backgroundImage : null,
      };
    });
    expect(uploadPreview.thumb).toEqual([160, 160]);
    expect(uploadPreview.previewRatio).toBe(uploadPreview.imageRatio);
    expect(uploadPreview.previewBackground).toContain('linear-gradient');

    await page.getByRole('button', { name: '自定义颜色' }).click();
    await page.getByLabel('HEX').fill('#12');
    await expect(page.getByTestId('tool-primary-button').first()).toBeDisabled();
    await expect(page.getByText('请输入有效的 HEX 颜色，例如 #5546D8')).toBeVisible();
    await page.getByLabel('HEX').fill('#22C55E');
    await setRange(page.getByRole('slider', { name: /不透明度/ }), 72);
    await chooseRatio(page, '4:3');

    const posted = await waitForPosted(page, env.posted);
    expect(posted.capability).toBe('matting');
    expect(posted.params).toMatchObject({
      selectedColor: 'custom',
      customColor: '#22C55E',
      customAlpha: 72,
      ratio: '4:3',
      resolution: '1k',
    });
    await expect(page.locator('.matting-result-editor')).toBeVisible({ timeout: 15000 });
  });

  test('去水印：MANUAL 遮罩与 PNG 输出', async ({ page, request }) => {
    const env = await setup(page, request, 'remove_watermark');
    await authed(page, '/watermark-remove', env.token, env.email);
    await uploadAndWait(page);
    await expect(page.getByTestId('local-redraw-stage')).toBeVisible();
    await expect(page.getByTestId('redraw-toolbar')).toHaveCount(1);
    await expect(page.getByTestId('redraw-toolbar').locator('input[type=range]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '抓手' })).toBeVisible();
    const rectTool = page.getByRole('button', { name: '框选' });
    await expect(rectTool).toHaveAttribute('aria-pressed', 'true');

    const stageMetrics = await page.getByTestId('local-redraw-stage').evaluate((stage) => {
      const canvas = stage.querySelector<HTMLElement>('[data-testid=redraw-canvas]');
      const toolbar = stage.querySelector<HTMLElement>('[data-testid=redraw-toolbar]');
      const footer = stage.querySelector<HTMLElement>('[data-testid=redraw-canvas-footer]');
      const stageRect = stage.getBoundingClientRect();
      const canvasRect = canvas?.getBoundingClientRect();
      const toolbarRect = toolbar?.getBoundingClientRect();
      const footerRect = footer?.getBoundingClientRect();
      return {
        stage: [Math.round(stageRect.width), Math.round(stageRect.height)],
        canvas: canvasRect ? [Math.round(canvasRect.width), Math.round(canvasRect.height)] : null,
        toolbar: toolbarRect ? [Math.round(toolbarRect.width), Math.round(toolbarRect.height)] : null,
        footer: footerRect ? [Math.round(footerRect.width), Math.round(footerRect.height)] : null,
      };
    });
    expect(stageMetrics.canvas).toEqual(stageMetrics.stage);
    expect(stageMetrics.toolbar).toEqual([194, 46]);
    // 工具栏/底栏的高是 46px（p-1 + 36px 按钮 + 2×1px 边框），与线上实拍一致。
    expect(stageMetrics.footer).toEqual([323, 46]);

    const canvas = page.getByTestId('redraw-image-frame');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box!.x + box!.width * 0.2, box!.y + box!.height * 0.55);
    await page.mouse.down();
    await page.mouse.move(box!.x + box!.width * 0.6, box!.y + box!.height * 0.75, { steps: 6 });
    await page.mouse.up();

    const mark = page.getByTestId('mask-mark').first();
    await expect(mark).toBeVisible();
    await expect(mark).toHaveAttribute('data-selected', 'true');
    await expect(mark.getByText('1', { exact: true })).toBeVisible();
    await expect(mark.getByTestId(/^mask-handle-/)).toHaveCount(4);
    await expect(mark.getByTestId('mask-handle-n')).toBeVisible();
    await expect(mark.getByTestId('mask-handle-e')).toBeVisible();
    await expect(mark.getByTestId('mask-handle-s')).toBeVisible();
    await expect(mark.getByTestId('mask-handle-w')).toBeVisible();
    await expect(page.getByTestId('redraw-prompt')).toHaveCount(1);
    await expect(page.getByTestId('redraw-shortcut-hint')).toHaveText(
      '快捷键：H 抓手 · Ctrl+Z 撤回 · Ctrl+Shift+Z 恢复 · +/- 缩放',
    );

    const posted = await waitForPosted(page, env.posted);
    expect(posted.params).toMatchObject({
      maskAssetId: 'asset-mask',
      detectionMode: 'MANUAL',
      outputFormat: 'PNG',
    });
    // 后端 mode 枚举只认 auto / region，误传 manual 会被扣费前 40001 拒绝。
    // 本用例把 /generate mock 成 200，只能靠 payload 断言守住前端契约。
    expect(posted.params).not.toHaveProperty('mode');
    await expect(page.getByTestId('redraw-result-stage')).toBeVisible({ timeout: 15000 });
    await expect(
      page.getByRole('slider', { name: '调整原图与结果图的对比位置' }),
    ).toBeVisible();
  });

  test('产品精修：模板码、补充要求与参考比例', async ({ page, request }) => {
    const env = await setup(page, request, 'enhance');
    await page.setViewportSize({ width: 1440, height: 900 });
    await authed(page, '/product-retouch', env.token, env.email);
    await uploadAndWait(page);
    await expectProductSourceLayout(page, PRODUCT_SOURCE_DESKTOP);

    await page.getByRole('radio', { name: '质感增强' }).click();
    await page.locator('textarea').first().fill('提升皮革纹理并保留金属高光');
    await chooseRatio(page, '4:3');

    const posted = await waitForPosted(page, env.posted);
    expect(posted.params).toMatchObject({
      templateCode: 'IT_PR_TEXTURE',
      additionalRequirement: '提升皮革纹理并保留金属高光',
      imageRatio: '4:3',
      ratio: '4:3',
    });
    await expect(page.locator('[data-slot=tool-result-body]')).toBeVisible({ timeout: 15000 });
  });

  test('图片翻译：目标语言、主体保护，且不发送 ratio', async ({ page, request }) => {
    const env = await setup(page, request, 'image_translate');
    await page.setViewportSize({ width: 1440, height: 900 });
    await authed(page, '/image-translate', env.token, env.email);
    await uploadAndWait(page);
    await expectProductSourceLayout(page, PRODUCT_SOURCE_DESKTOP);

    await page.getByRole('combobox', { name: '目标语言' }).click();
    await page.getByRole('option', { name: '日本語' }).click();
    await page.getByRole('switch').click();
    await chooseResolution(page, '2K');

    const posted = await waitForPosted(page, env.posted);
    expect(posted.params).toMatchObject({
      targetLang: 'ja-JP',
      targetLanguage: 'ja-JP',
      protectSubject: false,
      size: '2k',
    });
    expect(posted.params).not.toHaveProperty('ratio');
    await expect(page.locator('[data-slot=tool-result-body]')).toBeVisible({ timeout: 15000 });
  });

  test('智能扩图：按原图画布计算 placement 而非直接复制占比', async ({ page, request }) => {
    const env = await setup(page, request, 'expand');
    await page.setViewportSize({ width: 1440, height: 900 });
    await authed(page, '/image-expand', env.token, env.email);
    await uploadAndWait(page);

    const previewBox = page.getByRole('figure', { name: '原图在目标画布中的布局预览' });
    const previewImage = page.locator('img[data-expand-preview=true]');
    await expect(page.locator('.source-row')).toBeVisible();
    await expect(previewBox).toBeVisible();
    await expect(previewImage).toBeVisible();
    await expect(page.getByText('无法读取原图尺寸')).toHaveCount(0);
    // 预览盒用 max-height 而非固定宽高，boundingBox 比值不可信，读 CSS aspect-ratio。
    const previewAspect = await previewBox.evaluate((el) => {
      const [width, height] = getComputedStyle(el).aspectRatio.split('/').map(Number);
      return Number((width / height).toFixed(3));
    });
    expect(previewAspect).toBe(1.5);
    await expect(previewImage).toHaveAttribute(
      'style',
      /width: 80%; height: 80%; left: 10%; top: 10%/,
    );

    const uploadMetrics = await page.evaluate(() => {
      const rect = (selector: string) => {
        const box = document.querySelector<HTMLElement>(selector)?.getBoundingClientRect();
        return box ? [Math.round(box.width), Math.round(box.height)] : null;
      };
      return {
        card: rect('.smart-expand-page [data-slot=section-card]'),
        row: rect('.source-row'),
        thumb: rect('.source-row > button'),
        reupload: rect('.source-row > div > button'),
        preview: rect('figure[aria-label="原图在目标画布中的布局预览"]'),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    expect(uploadMetrics).toEqual({
      card: [428, 220],
      row: [396, 160],
      thumb: [160, 160],
      reupload: [88, 40],
      preview: [528, 680],
      overflow: 0,
    });

    await page.getByRole('textbox', { name: '自定义占比' }).fill('0');
    await expect(page.getByTestId('tool-primary-button').first()).toBeDisabled();
    await expect(page.getByText('请输入 1-99 之间的整数占比')).toBeVisible();
    await page.getByRole('textbox', { name: '自定义占比' }).fill('100');
    await expect(page.getByTestId('tool-primary-button').first()).toBeDisabled();
    await page.getByRole('textbox', { name: '自定义占比' }).fill('35');
    await page.getByRole('textbox', { name: '自定义占比' }).blur();
    await expect(previewImage).toHaveAttribute('style', /width: 35%/);
    await page.getByRole('radio', { name: '100%' }).click();
    await expect(previewImage).toHaveAttribute('style', /width: 100%/);
    await expect(page.getByTestId('tool-primary-button').first()).toBeEnabled();
    await page.getByRole('textbox', { name: '自定义占比' }).fill('60');
    await page.getByRole('radio', { name: '原图右下' }).click();
    await chooseRatio(page, '4:3');
    await expect
      .poll(async () =>
        previewBox.evaluate((el) => {
          const value = getComputedStyle(el).aspectRatio;
          const [width, height] = value.split('/').map((part) => Number(part.trim()));
          return Number((width / height).toFixed(3));
        }),
      )
      .toBe(1.333);
    await expect(previewImage).toHaveAttribute(
      'style',
      /width: 60%; height: 53\.3333%; left: 40%; top: 46\.6667%/,
    );

    const posted = await waitForPosted(page, env.posted);
    expect(posted.params).toMatchObject({
      occupy: 60,
      position: 'bottom-right',
      targetImageRatio: '4:3',
      ratio: '4:3',
      placementX: 0.4,
      placementY: 0.466667,
      placementWidth: 0.6,
      placementHeight: 0.533333,
    });
    // 扩图结果与构图预览同位置：右栏直接是大图卡，不走通用「生成结果」网格。
    await expect(
      page.locator('.pk-workspace.smart-expand-page .product-retouch-result-card'),
    ).toBeVisible({ timeout: 15000 });
  });

  test('商品换色：提交解析后的 targetColor 并兼容 customColor', async ({ page, request }) => {
    const env = await setup(page, request, 'recolor');
    await page.setViewportSize({ width: 1440, height: 900 });
    await authed(page, '/product-recolor', env.token, env.email);
    await uploadAndWait(page);
    await expectProductSourceLayout(page, PRODUCT_SOURCE_DESKTOP);

    await page.getByRole('button', { name: '自定义颜色' }).click();
    await page.getByLabel('HEX').fill('#12345');
    await expect(page.getByTestId('tool-primary-button').first()).toBeDisabled();
    await expect(page.getByText('请输入有效的 HEX 颜色，例如 #5546D8')).toBeVisible();
    await page.getByLabel('HEX').fill('#7B2FF7');

    // 任务响应延迟，先检查生成态是否真的有可见骨架，而不是整块白板。
    await page.unroute(`**/api/v1/tasks/${TASK_ID}`);
    await page.route(`**/api/v1/tasks/${TASK_ID}`, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 900));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(succeededTask('recolor')),
      });
    });

    const posted = await waitForPosted(page, env.posted);
    expect(posted.params).toMatchObject({
      targetColor: '#7B2FF7',
      customColor: '#7B2FF7',
    });

    await expect(page.locator('main.product-recolor-result')).toBeVisible();
    const generating = await page.evaluate(() => {
      const box = (selector: string) => {
        const rect = document.querySelector<HTMLElement>(selector)?.getBoundingClientRect();
        return rect ? { top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height } : null;
      };
      return {
        pane: box('[data-slot=tool-result-pane]'),
        card: box('[data-slot=tool-result-pane] main.product-recolor-result > div > div'),
        tip: box('[data-slot=state-loading-tip]'),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    expect(generating.card).not.toBeNull();
    expect(generating.card!.width).toBeGreaterThan(400);
    expect(generating.card!.height).toBeGreaterThan(200);
    expect(generating.tip!.top).toBeLessThanOrEqual(generating.pane!.bottom);
    expect(generating.overflow).toBe(0);

    await expect(page.locator('[data-slot=tool-result-pane] main.product-recolor-result figure.product-retouch-result-card')).toBeVisible({
      timeout: 15000,
    });
    const desktopResult = await page.evaluate(() => {
      const box = (selector: string) => {
        const rect = document.querySelector<HTMLElement>(selector)?.getBoundingClientRect();
        return rect ? { top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height } : null;
      };
      const figure = document.querySelector<HTMLElement>(
        '[data-slot=tool-result-pane] main.product-recolor-result figure.product-retouch-result-card',
      );
      const downloadButton = [...(figure?.querySelectorAll<HTMLElement>('button') ?? [])].find(
        (button) => button.textContent?.includes('下载'),
      );
      const downloadRect = downloadButton?.getBoundingClientRect();
      return {
        pane: box('[data-slot=tool-result-pane]'),
        card: box('[data-slot=tool-result-pane] main.product-recolor-result figure.product-retouch-result-card'),
        badge: box('[data-slot=tool-result-pane] main.product-recolor-result figure > button > span'),
        download: downloadRect
          ? {
              top: downloadRect.top,
              bottom: downloadRect.bottom,
              width: downloadRect.width,
              height: downloadRect.height,
            }
          : null,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    expect(desktopResult.card!.width).toBeGreaterThan(500);
    expect(desktopResult.card!.bottom).toBeLessThanOrEqual(desktopResult.pane!.bottom + 1);
    expect(desktopResult.badge!.width).toBeGreaterThan(40);
    expect(desktopResult.download!.width).toBeGreaterThan(40);
    expect(desktopResult.overflow).toBe(0);

    // 窄屏成功后结果栏按线上实拍 360px 下限收高，结果卡不产生横向溢出。
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileResult = await page.evaluate(() => {
      const box = (selector: string) => {
        const rect = document.querySelector<HTMLElement>(selector)?.getBoundingClientRect();
        return rect ? { top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height } : null;
      };
      return {
        pane: box('[data-slot=tool-result-pane]'),
        card: box('[data-slot=tool-result-pane] main.product-recolor-result figure.product-retouch-result-card'),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    expect(mobileResult.pane!.height).toBeLessThan(600);
    expect(mobileResult.card!.width).toBeGreaterThan(320);
    expect(mobileResult.overflow).toBe(0);

    // 再次提交仍经过同一延迟路由，验证移动端生成中也不会撑出 720px 白板。
    await page.getByTestId('tool-primary-button').first().click();
    await expect(page.locator('[data-slot=state-loading]')).toBeVisible();
    const mobileGenerating = await page.evaluate(() => {
      const box = (selector: string) => {
        const rect = document.querySelector<HTMLElement>(selector)?.getBoundingClientRect();
        return rect ? { top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height } : null;
      };
      return {
        pane: box('[data-slot=tool-result-pane]'),
        card: box('[data-slot=tool-result-pane] main.product-recolor-result > div > div'),
        tip: box('[data-slot=state-loading-tip]'),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    expect(mobileGenerating.pane!.height).toBeLessThan(500);
    expect(mobileGenerating.card!.width).toBeGreaterThan(300);
    expect(mobileGenerating.tip!.top).toBeLessThanOrEqual(mobileGenerating.pane!.bottom);
    expect(mobileGenerating.overflow).toBe(0);
    await expect(page.locator('[data-slot=tool-result-pane] main.product-recolor-result figure.product-retouch-result-card')).toBeVisible({
      timeout: 15000,
    });
  });

  test('商品换色：已有一张图时仍可从素材库再次导入并替换', async ({ page, request }) => {
    const env = await setup(page, request, 'recolor');
    await page.setViewportSize({ width: 1440, height: 900 });
    const libraryItems = ['library-one.png', 'library-two.png'].map((filename, index) => ({
      id: `asset-library-${index + 1}`,
      projectId: 'project-e2e',
      ownerId: 'u1',
      kind: 'original',
      sourceUrl: `/uploads/library/${filename}`,
      signedUrl: null,
      width: 240,
      height: 160,
      format: 'image/png',
      sizeBytes: SOURCE_PNG.length,
      createdAt: new Date().toISOString(),
    }));
    await page.route(/\/api\/v1\/assets(?:\?.*)?$/, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 0,
          data: { items: libraryItems, total: libraryItems.length, limit: 120, offset: 0 },
          message: '',
        }),
      }),
    );

    await authed(page, '/product-recolor', env.token, env.email);
    await page.getByRole('button', { name: '从素材库导入' }).click();
    const library = page.getByRole('dialog', { name: '从素材库导入' });
    const libraryCards = library.locator('button').filter({ has: page.locator('img') });
    await expect(libraryCards).toHaveCount(2);
    await libraryCards.nth(0).click();
    await page.getByRole('button', { name: '使用此素材' }).click();
    await expect(page.locator('.source-row img')).toHaveAttribute(
      'src',
      /library-one\.png/,
    );

    // 单图替换不是「剩余 0 个图片位」：再次打开必须仍可选 1 张。
    await page.getByRole('button', { name: '从素材库导入' }).click();
    await expect(library.getByText(/最多选择 1 张/)).toBeVisible();
    await expect(libraryCards).toHaveCount(2);
    await libraryCards.nth(1).click();
    await page.getByRole('button', { name: '使用此素材' }).click();
    await expect(page.locator('.source-row img')).toHaveAttribute(
      'src',
      /library-two\.png/,
    );
  });

  test('旋转角度：拖拽预览有效并提交线上实拍角度字段', async ({ page, request }) => {
    const env = await setup(page, request, 'rotate');
    await page.setViewportSize({ width: 1440, height: 900 });
    await authed(page, '/rotate-angle', env.token, env.email);
    await uploadAndWait(page);
    await expectProductSourceLayout(page, PRODUCT_SOURCE_DESKTOP_ROTATE);

    const preview = page.locator('.rotate-angle-preview');
    const valueText = page.locator('[data-slot=range-row] [data-slot=range-value]').first();
    const before = await valueText.textContent();
    await preview.scrollIntoViewIfNeeded();
    const box = await preview.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.mouse.down();
    await page.mouse.move(box!.x + box!.width / 2 + 55, box!.y + box!.height / 2 - 18, { steps: 6 });
    await page.mouse.up();
    await expect(valueText).not.toHaveText(before ?? '');

    // 旋转 -90→35：12×PageUp(10) + 5×ArrowRight(1)；倾斜 -30→20：5×PageUp；缩放 0.8→1.1：3×PageUp(0.1)
    await setSlider(page.getByRole('slider', { name: '旋转' }), [
      'Home',
      ...Array(12).fill('PageUp'),
      ...Array(5).fill('ArrowRight'),
    ]);
    await setSlider(page.getByRole('slider', { name: '倾斜' }), ['Home', ...Array(5).fill('PageUp')]);
    await setSlider(page.getByRole('slider', { name: '缩放' }), ['Home', ...Array(3).fill('PageUp')]);
    await chooseRatio(page, '16:9');

    const posted = await waitForPosted(page, env.posted);
    expect(posted.params).toMatchObject({
      azimuthDeg: -35,
      elevationDeg: 20,
      zoomFactor: 1.1,
      yaw: 35,
      pitch: 20,
      zoom: 1.1,
      imageRatio: '16:9',
    });
    await expect(page.locator('[data-slot=tool-result-body]')).toBeVisible({ timeout: 15000 });
  });

  test('任务失败：展示失败结果，保留重新生成入口', async ({ page, request }) => {
    const env = await setup(page, request, 'matting');
    await page.unroute(`**/api/v1/tasks/${TASK_ID}`);
    await page.route(`**/api/v1/tasks/${TASK_ID}`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 0,
          data: {
            id: TASK_ID,
            projectId: 'project-e2e',
            capability: 'matting',
            status: 'failed',
            inputAssetIds: ['asset-original'],
            params: {},
            outputAsset: null,
            errorCode: '42204',
          },
          message: '',
        }),
      }),
    );
    await authed(page, '/background-remove', env.token, env.email);
    await uploadAndWait(page);

    await waitForPosted(page, env.posted);
    await expect(page.getByTestId('tool-result-failed')).toContainText('生成失败', {
      timeout: 15000,
    });
    await expect(page.getByRole('button', { name: /重新生成/ })).toBeVisible();
  });

  test('去水印失败后可回到标注画布重新调整遮罩', async ({ page, request }) => {
    const env = await setup(page, request, 'remove_watermark');
    await page.unroute(`**/api/v1/tasks/${TASK_ID}`);
    await page.route(`**/api/v1/tasks/${TASK_ID}`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 0,
          data: {
            id: TASK_ID,
            projectId: 'project-e2e',
            capability: 'remove_watermark',
            status: 'failed',
            inputAssetIds: ['asset-original'],
            params: {},
            outputAsset: null,
            errorCode: '42201',
          },
          message: '',
        }),
      }),
    );
    await authed(page, '/watermark-remove', env.token, env.email);
    await uploadAndWait(page);

    const canvas = page.getByTestId('redraw-image-frame');
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box!.x + box!.width * 0.25, box!.y + box!.height * 0.6);
    await page.mouse.down();
    await page.mouse.move(box!.x + box!.width * 0.65, box!.y + box!.height * 0.75, { steps: 6 });
    await page.mouse.up();

    await waitForPosted(page, env.posted);
    await expect(page.getByTestId('tool-result-failed')).toContainText('生成失败', {
      timeout: 15000,
    });
    await page.getByRole('button', { name: '重新标注' }).click();
    await expect(canvas).toBeVisible();
    await expect(page.getByTestId('mask-mark')).toHaveCount(0);
    await expect(page.getByTestId('tool-primary-button').first()).toBeDisabled();
  });

  test('历史结果：支持灯箱预览、复用为当前输入，并清理旧结果态', async ({ page, request }) => {
    const env = await setup(page, request, 'enhance');
    // 历史列表走分页接口 `/tasks/page`（旧 `/tasks` 返回整量数组），两个都拦，
    // 形状各自对上。
    const historyTask = {
      id: 'task-history-e2e',
      projectId: 'project-e2e',
      capability: 'enhance',
      status: 'succeeded',
      inputAssetIds: ['asset-old'],
      params: {},
      createdAt: '2026-10-25T12:00:00.000Z',
      outputAsset: {
        id: 'asset-history',
        sourceUrl: '/uploads/generated/history.png',
        signedUrl: null,
        width: 240,
        height: 160,
        format: 'image/png',
      },
    };
    await page.unroute(/\/api\/v1\/tasks(?:\/page)?(?:\?.*)?$/);
    await page.route(/\/api\/v1\/tasks(?:\/page)?(?:\?.*)?$/, (route) => {
      const isPaged = route.request().url().includes('/api/v1/tasks/page');
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 0,
          data: isPaged ? { items: [historyTask], total: 1, limit: 50, offset: 0 } : [historyTask],
          message: '',
        }),
      });
    });
    await authed(page, '/product-retouch', env.token, env.email);

    await uploadAndWait(page);
    await waitForPosted(page, env.posted);
    await expect(page.locator('[data-slot=tool-result-body]')).toBeVisible({ timeout: 15000 });

    await page.getByRole('tab', { name: /创作结果/ }).click();
    const pane = page.getByTestId('product-retouch-history-content');
    await expect(pane.locator('article')).toHaveCount(1);
    await expect(pane.getByRole('button', { name: '预览历史结果' })).toBeVisible();

    await pane.getByRole('button', { name: '预览历史结果' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: '关闭预览' }).click();

    await pane.getByRole('button', { name: '重新生成' }).click();
    await expect(page.locator('.source-row img')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('已把历史结果加入上传位')).toBeVisible();
    await page.getByRole('tab', { name: '创作画布' }).click();
    await expect(page.locator('[data-slot=tool-result-body]')).toHaveCount(0);
  });
});

test.describe('色板复刻', () => {
  test('白色/透明底独立可见，选中渲染 15px 勾，自定义色切换为当前色', async ({ page, request }) => {
    const env = await setup(page, request, 'matting');
    await page.setViewportSize({ width: 1440, height: 900 });
    await authed(page, '/background-remove', env.token, env.email);

    const root = page.getByTestId('color-swatch-grid');
    await expect(root).toBeVisible();
    await expect(root.getByRole('button')).toHaveCount(7);

    const metrics = await root.evaluate((el) => {
      const options = [...el.querySelectorAll<HTMLElement>('button')];
      const active = el.querySelector<HTMLElement>('button[aria-pressed=true]');
      const white = options.find((option) => option.getAttribute('aria-label') === '白色') ?? null;
      const check = active?.querySelector('svg');
      const custom = el.querySelector<HTMLElement>('[data-testid=color-custom-trigger]');
      return {
        columnGap: getComputedStyle(el).columnGap,
        sizes: options.map((node) => {
          const r = node.getBoundingClientRect();
          return [Math.round(r.width), Math.round(r.height)];
        }),
        activeSvg: check
          ? {
              width: Math.round(check.getBoundingClientRect().width),
              height: Math.round(check.getBoundingClientRect().height),
              color: getComputedStyle(check).color,
              background: getComputedStyle(check).backgroundColor,
            }
          : null,
        white: white
          ? {
              border: getComputedStyle(white).border,
              background: getComputedStyle(white).backgroundColor,
            }
          : null,
        custom: custom
          ? {
              backgroundImage: getComputedStyle(custom).backgroundImage,
              imageDisplay: custom.querySelector('img') ? getComputedStyle(custom.querySelector('img')!).display : null,
            }
          : null,
      };
    });

    expect(metrics.columnGap).toBe('16px');
    expect(metrics.sizes).toEqual(Array.from({ length: 7 }, () => [40, 40]));
    expect(metrics.activeSvg).toEqual({
      width: 15,
      height: 15,
      color: 'rgb(85, 70, 216)',
      background: 'rgb(255, 255, 255)',
    });
    expect(metrics.white).toEqual({ border: '1px solid rgb(223, 227, 235)', background: 'rgb(255, 255, 255)' });
    expect(metrics.custom?.backgroundImage).toContain('/static/color.svg');
    expect(metrics.custom?.imageDisplay).toBe('block');

    await page.getByRole('button', { name: '白色' }).click();
    const activeWhite = await root.locator('button[aria-pressed=true][aria-label=白色]').evaluate((el) => {
      const svg = el.querySelector('svg');
      return svg
        ? { color: getComputedStyle(svg).color, background: getComputedStyle(svg).backgroundColor }
        : null;
    });
    expect(activeWhite).toEqual({ color: 'rgb(85, 70, 216)', background: 'rgb(255, 255, 255)' });

    const custom = page.getByTestId('color-custom-trigger');
    await custom.click();
    // 选中的自定义色块保留 img 但隐藏，背景换成当前色。
    await expect(custom.locator('img')).toBeHidden();
    const selected = await custom.evaluate((el) => {
      const svg = el.querySelector('svg');
      const img = el.querySelector('img');
      return {
        background: getComputedStyle(el).backgroundColor,
        imageDisplay: img ? getComputedStyle(img).display : null,
        check: svg
          ? {
              width: Math.round(svg.getBoundingClientRect().width),
              color: getComputedStyle(svg).color,
              background: getComputedStyle(svg).backgroundColor,
            }
          : null,
      };
    });
    expect(selected).toEqual({
      background: 'rgb(85, 70, 216)',
      imageDisplay: 'none',
      check: { width: 15, color: 'rgb(85, 70, 216)', background: 'rgb(255, 255, 255)' },
    });
  });
});

test.describe('移动端布局烟测', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('8 个工具页均保持可操作且无横向溢出，去水印画布可框选', async ({ page, request }) => {
    // 这条用例要连跑 8 个路由 + 4 次上传，默认 60s 不够。
    test.setTimeout(150_000);
    const env = await setup(page, request, 'matting');
    const routes = [
      '/local-redraw',
      '/background-remove',
      '/watermark-remove',
      '/product-retouch',
      '/image-translate',
      '/image-expand',
      '/product-recolor',
      '/rotate-angle',
    ];
    await authed(page, routes[0], env.token, env.email);

    for (const route of routes) {
      await page.goto(`${UI}${route}`);
      await expect(page.locator('[data-tool-workspace]')).toBeVisible({ timeout: 15000 });
      await expect(page.getByTestId('tool-primary-button').first()).toBeVisible();
      await expect(page.getByTestId('tool-primary-button').first()).toBeDisabled();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${route} 横向溢出 ${overflow}px`).toBeLessThanOrEqual(1);
    }

    await page.goto(`${UI}/watermark-remove`);
    await uploadAndWait(page);
    await page.getByTestId('local-redraw-stage').scrollIntoViewIfNeeded();
    const frame = page.getByTestId('redraw-image-frame');
    await expect(frame).toBeVisible({ timeout: 15000 });
    const frameBox = await frame.boundingBox();
    expect(frameBox).not.toBeNull();
    await page.mouse.move(frameBox!.x + frameBox!.width * 0.25, frameBox!.y + frameBox!.height * 0.3);
    await page.mouse.down();
    await page.mouse.move(frameBox!.x + frameBox!.width * 0.7, frameBox!.y + frameBox!.height * 0.7, { steps: 8 });
    await page.mouse.up();
    await expect(page.getByTestId('mask-mark')).toBeVisible();

    const metrics = await page.evaluate(() => {
      const canvas = document.querySelector<HTMLElement>('[data-testid=redraw-canvas]');
      const toolbar = document.querySelector<HTMLElement>('[data-testid=redraw-toolbar]');
      const footer = document.querySelector<HTMLElement>('[data-testid=redraw-canvas-footer]');
      const stage = document.querySelector<HTMLElement>('[data-testid=local-redraw-stage]');
      const stageRect = stage?.getBoundingClientRect();
      const canvasRect = canvas?.getBoundingClientRect();
      const toolbarRect = toolbar?.getBoundingClientRect();
      const footerRect = footer?.getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        stage: stageRect ? [Math.round(stageRect.width), Math.round(stageRect.height)] : null,
        canvas: canvasRect ? [Math.round(canvasRect.width), Math.round(canvasRect.height)] : null,
        toolbar: toolbarRect ? { x: Math.round(toolbarRect.x), size: [Math.round(toolbarRect.width), Math.round(toolbarRect.height)] } : null,
        footer: footerRect ? [Math.round(footerRect.width), Math.round(footerRect.height)] : null,
      };
    });
    expect(metrics.overflow).toBeLessThanOrEqual(1);
    expect(metrics.canvas).toEqual(metrics.stage);
    // 390px 视口：工具栏 194×46 在舞台顶栏内居中，实测左边界 94。
    expect(metrics.toolbar).toEqual({ x: 94, size: [194, 46] });
    expect(metrics.footer).toEqual([323, 46]);

    await page.goto(`${UI}/background-remove`);
    await uploadAndWait(page);
    await expect(page.locator('.background-source-row')).toBeVisible();
    const mattingUpload = await page.evaluate(() => {
      const thumb = document.querySelector<HTMLElement>('.background-source-preview');
      const reupload = document.querySelector<HTMLElement>('.background-source-reupload');
      const preview = document.querySelector<HTMLElement>('.background-remove-source-preview');
      const img = preview?.querySelector<HTMLImageElement>('img');
      const thumbRect = thumb?.getBoundingClientRect();
      const reuploadRect = reupload?.getBoundingClientRect();
      const previewRect = preview?.getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        thumb: thumbRect ? [Math.round(thumbRect.width), Math.round(thumbRect.height)] : null,
        reupload: reuploadRect ? [Math.round(reuploadRect.width), Math.round(reuploadRect.height)] : null,
        previewRatio: previewRect ? +(previewRect.width / previewRect.height).toFixed(3) : null,
        imageRatio: img ? +(img.naturalWidth / img.naturalHeight).toFixed(3) : null,
      };
    });
    expect(mattingUpload.overflow).toBeLessThanOrEqual(1);
    expect(mattingUpload.thumb).toEqual([160, 160]);
    expect(mattingUpload.reupload).toEqual([88, 40]);
    expect(mattingUpload.previewRatio).toBe(mattingUpload.imageRatio);

    await page.goto(`${UI}/image-expand`);
    await uploadAndWait(page);
    await expect(page.locator('.source-row')).toBeVisible();
    const expandUpload = await page.evaluate(() => {
      const rect = (selector: string) => {
        const box = document.querySelector<HTMLElement>(selector)?.getBoundingClientRect();
        return box ? [Math.round(box.width), Math.round(box.height)] : null;
      };
      const cards = [...document.querySelectorAll<HTMLElement>('.smart-expand-page [data-slot=section-card]')].map(
        (card) => {
          const box = card.getBoundingClientRect();
          return [Math.round(box.width), Math.round(box.height)];
        },
      );
      return {
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        uploadCard: rect('.smart-expand-page [data-slot=section-card]'),
        row: rect('.source-row'),
        thumb: rect('.source-row > button'),
        reupload: rect('.source-row > div > button'),
        scaleCard: cards[1] ?? null,
        positionCard: cards[2] ?? null,
        preview: rect('figure[aria-label="原图在目标画布中的布局预览"]'),
      };
    });
    expect(expandUpload).toEqual({
      overflow: 0,
      uploadCard: [370, 214],
      row: [310, 160],
      thumb: [160, 160],
      reupload: [88, 40],
      scaleCard: [370, 100],
      positionCard: [370, 164],
      preview: [322, 672],
    });

    for (const [route, expected] of [
      ['/image-translate', PRODUCT_SOURCE_MOBILE],
      ['/product-retouch', PRODUCT_SOURCE_MOBILE],
      ['/product-recolor', PRODUCT_SOURCE_RECOLOR_MOBILE],
      ['/rotate-angle', PRODUCT_SOURCE_ROTATE_MOBILE],
    ] as const) {
      await page.goto(`${UI}${route}`);
      await uploadAndWait(page);
      await expectProductSourceLayout(page, expected);
    }
  });

  test('局部重绘移动历史结果位于共享上下文内，可预览并复用', async ({ page, request }) => {
    const env = await setup(page, request, 'local_redraw');
    const historyTask = {
      id: 'task-redraw-history',
      projectId: 'project-e2e',
      capability: 'local_redraw',
      status: 'succeeded',
      createdAt: '2026-10-25T12:00:00.000Z',
      outputAsset: {
        id: 'asset-redraw-history',
        sourceUrl: '/uploads/generated/redraw-history.png',
        signedUrl: null,
        width: 240,
        height: 160,
        format: 'image/png',
      },
    };
    /*
     * 历史列表走分页接口 `/tasks/page`，返回信封是 `{items,total,limit,offset}`；
     * 旧的 `/tasks` 返回整量数组。两个都拦，形状各自对上 ——
     * 只拦旧的，页面请求 `/tasks/page` 会拿到 setup() 里的空数组，历史抽屉里
     * 就没有「使用历史结果继续创作」可点。
     */
    await page.unroute(/\/api\/v1\/tasks(?:\/page)?(?:\?.*)?$/);
    await page.route(/\/api\/v1\/tasks(?:\/page)?(?:\?.*)?$/, (route) => {
      const isPaged = route.request().url().includes('/api/v1/tasks/page');
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 0,
          data: isPaged
            ? { items: [historyTask], total: 1, limit: 50, offset: 0 }
            : [historyTask],
          message: '',
        }),
      });
    });
    await authed(page, '/local-redraw', env.token, env.email);

    await page.getByRole('tab', { name: /创作结果/ }).click();
    const history = page.getByTestId('redraw-history-content');
    await expect(history).toBeVisible();
    await expect(history.getByRole('button', { name: '重新生成' })).toBeVisible();
    // 历史缩略图覆盖在卡片上，普通 click 会被 img 拦截；这里直接触发按钮。
    await history.getByRole('button', { name: '重新生成' }).click({ force: true });
    // 局部重绘的上传位是页面自绘的「160×160 预览 + 重新编辑/重新上传」
    // (线上实拍 source-row 结构)，不是默认 pk-thumb 缩略图网格。
    await expect(page.locator('.local-source-preview img')).toBeVisible({ timeout: 15000 });
  });
});
