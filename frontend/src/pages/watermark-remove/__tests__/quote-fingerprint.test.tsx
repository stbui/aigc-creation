import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  message: {
    error: vi.fn(),
    warning: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
  },
  run: vi.fn(),
}));

vi.mock('../../../lib/models', async () => {
  const actual = await vi.importActual<typeof import('../../../lib/models')>('../../../lib/models');
  return { ...actual, loadModels: vi.fn() };
});

// 网络报价：按模型分组返回不同金额，用来验证「换模型 = 换价」走的是页面那份状态
vi.mock('../../../lib/api', async () => {
  const actual = await vi.importActual<typeof import('../../../lib/api')>('../../../lib/api');
  return {
    ...actual,
    modelsApi: {
      ...actual.modelsApi,
      quote: vi.fn(),
    },
    assetSrc: () => null,
    toAbsoluteUrl: () => null,
  };
});

vi.mock('../../../context/AuthContext', () => ({
  useAuth: () => ({ token: 't', openLogin: vi.fn() }),
}));
vi.mock('../../../hooks/useCapabilityRuntime', () => ({
  useCapabilityRuntime: () => ({ blocked: false, reason: null }),
}));
vi.mock('../../../hooks/useCreditLabel', () => ({
  useCreditLabel: () => undefined,
  useCreditCost: () => 0,
}));
vi.mock('../../../hooks/useProject', () => ({ useProject: () => ({ ensureProject: vi.fn() }) }));
vi.mock('../../../hooks/useToolTask', () => ({
  useToolTask: () => ({
    submitting: false,
    result: null,
    setResult: vi.fn(),
    run: mocks.run,
    invalidate: vi.fn(),
  }),
}));
vi.mock('../../../hooks/useToolHistory', () => ({
  useToolHistory: () => ({ tasks: [], loading: false, error: null, retry: vi.fn() }),
}));
vi.mock('../../../hooks/useToolUploadSlots', () => ({
  useToolUploadSlots: () => ({
    images: [{ id: 'src-1', url: '/uploads/source.png', name: 'source.png' }],
    uploading: false,
    library: {
      open: false,
      openLibrary: vi.fn(),
      closeLibrary: vi.fn(),
      loading: false,
      items: [],
    },
    mobileOpen: false,
    setMobileOpen: vi.fn(),
    allowedAccept: 'image/*',
    uploadFiles: vi.fn(),
    removeImage: vi.fn(),
    pickFromLibrary: vi.fn(),
    addMobileAssets: vi.fn(),
    reuseHistoryTask: vi.fn(),
  }),
}));
vi.mock('../../../ui', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../ui')>();
  return { ...actual, useApp: () => ({ message: mocks.message }) };
});
vi.mock('../api', () => ({ assetsApi: { upload: vi.fn() }, assetThumbUrl: () => null }));
// 遮罩已画好：提交门禁此时只取决于报价是否对应当下参数
vi.mock('../useMaskEditor', () => ({
  useMaskEditor: () => ({
    painter: { current: null },
    tool: 'rect',
    setTool: vi.fn(),
    zoom: 100,
    pan: { x: 0, y: 0 },
    setPan: vi.fn(),
    painted: true,
    canUndo: false,
    canRedo: false,
    regions: [{ id: 1, x: 0, y: 0, width: 1, height: 1 }],
    onState: vi.fn(),
    onRemoveRegion: vi.fn(),
    onZoomIn: vi.fn(),
    onZoomOut: vi.fn(),
    reset: vi.fn(),
    clear: vi.fn(),
  }),
}));

import { modelsApi } from '../../../lib/api';
import { loadModels, type PublicModelGroup, quoteFingerprintOf } from '../../../lib/models';
import { ModelPicker } from '../components';
import { useWatermarkRemove } from '../hooks';
import { WatermarkRemovePage } from '../page';

/**
 * Item 89 回归：去除水印页主按钮曾被永久禁用。
 *
 * 根因有两层：
 *   1. 两处各写一份「报价指纹」，`ModelPicker` 上报的串与页面判据自造的串
 *      永不相等，`quoteReady` 恒为 false；
 *   2. 报价状态原本寄生在 `ModelPicker` 里，而选择器只挂在高级设置浮层中 ——
 *      浮层不展开时没有任何组件上报报价。
 *
 * 现在的契约：报价与指纹只在 `hooks/useModelQuote` 一处维护，由页面层调用，
 * `ModelPicker` 只是渲染层；`canSubmit` 仍要求「报价对应当下参数」。
 */

const CAPABILITY = 'remove_watermark';

const model: PublicModelGroup = {
  id: 'remove_watermark:watermark-model',
  capability: CAPABILITY,
  modelKey: 'watermark-model',
  name: '仿真图像·去水印',
  icon: '',
  description: '',
  available: true,
  billingMode: 'fixed_request',
  priceLabel: '',
  displayPrice: 10,
  sortOrder: 0,
  capabilitySpec: {
    version: 1,
    capability: 'image',
    inputs: { image: { min: 1, max: 1 }, mask: { min: 1, max: 1 } },
  },
  supplyCount: 1,
};

const alternativeModel: PublicModelGroup = {
  ...model,
  id: 'remove_watermark:watermark-model-hq',
  modelKey: 'watermark-model-hq',
  name: '仿真图像·去水印（高质量）',
  displayPrice: 30,
  sortOrder: 1,
};

const UPLOAD_SPEC = { title: '上传图片', required: true, max: 1, hint: '' };

const INITIAL_OPTIONS = { ratio: 'original', resolution: '1k' };

/** 报价金额（微积分）：主模型 10 积分，高质量 30 积分 */
function quoteFor(modelKey: string) {
  return {
    quote: {
      capabilityId: CAPABILITY,
      modelKey,
      billingMode: 'fixed_request',
      quantity: 1,
      amountMicrocredits: modelKey === alternativeModel.modelKey ? 30_000_000 : 10_000_000,
      estimated: false,
      note: '',
    },
  };
}

const uploadSpec = UPLOAD_SPEC as unknown as Parameters<typeof useWatermarkRemove>[0];

describe('去除水印报价指纹', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    vi.mocked(loadModels).mockResolvedValue([model, alternativeModel]);
    vi.mocked(modelsApi.quote).mockImplementation(async (_capability, modelKey) =>
      quoteFor(modelKey),
    );
  });

  it('报价回来且对应当下参数时 quoteReady 与 canSubmit 均为 true', async () => {
    const { result } = renderHook(() => useWatermarkRemove(uploadSpec));

    // 目录尚未解析出模型 / 报价未回：仍禁用
    expect(result.current.task.canSubmit).toBe(false);

    await waitFor(() => expect(result.current.task.canSubmit).toBe(true), { timeout: 5000 });
    expect(result.current.pricing.quoteReady).toBe(true);
  });

  it('参数已改但新报价未回来时禁用（旧指纹不再匹配），新报价回来后恢复', async () => {
    const { result } = renderHook(() => useWatermarkRemove(uploadSpec));
    await waitFor(() => expect(result.current.task.canSubmit).toBe(true), { timeout: 5000 });

    act(() => result.current.pricing.setResolution('2k'));

    // 旧报价仍在 state 里，但已不对应当下参数
    expect(result.current.pricing.quoteReady).toBe(false);
    expect(result.current.task.canSubmit).toBe(false);

    await waitFor(() => expect(result.current.task.canSubmit).toBe(true), { timeout: 5000 });
    expect(result.current.pricing.quoteState.fingerprint).toBe(
      quoteFingerprintOf(CAPABILITY, model.id, { ratio: 'original', resolution: '2k' }),
    );
  });

  it('模型不可用时即使报价一致也禁用', async () => {
    vi.mocked(loadModels).mockResolvedValue([{ ...model, available: false }]);

    const { result } = renderHook(() => useWatermarkRemove(uploadSpec));
    // 等目录加载 + 报价窗口过去
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 900));
    });

    expect(result.current.pricing.quoteReady).toBe(false);
    expect(result.current.task.canSubmit).toBe(false);
  });

  it('报价参数对象由页面统一提供，指纹与页面判据同源', async () => {
    const { result } = renderHook(() => useWatermarkRemove(uploadSpec));
    await waitFor(() => expect(result.current.task.canSubmit).toBe(true), { timeout: 5000 });

    const { quoteOptions, quoteState } = result.current.pricing;
    expect(quoteOptions).toEqual(INITIAL_OPTIONS);
    expect(quoteState.fingerprint).toBe(quoteFingerprintOf(CAPABILITY, model.id, quoteOptions));
  });

  it('真实选择器改选模型后，页面报价与价签跟随（不是选择器自己的副本）', async () => {
    const { result } = renderHook(() => useWatermarkRemove(uploadSpec));
    await waitFor(() => expect(result.current.task.canSubmit).toBe(true), { timeout: 5000 });
    expect(result.current.pricing.creditLabel).toBe('本次约 10 积分（按所选模型）');

    render(
      <ModelPicker
        capability={CAPABILITY}
        requiredInputs={['mask']}
        options={result.current.pricing.quoteOptions}
        state={result.current.pricing.quoteState}
      />,
    );

    await waitFor(() => expect(screen.getAllByTestId('model-option')).toHaveLength(2));
    const hqButton = screen
      .getAllByTestId('model-option')
      .find((node) => node.getAttribute('data-model-id') === alternativeModel.id);
    expect(hqButton).toBeTruthy();

    fireEvent.click(hqButton as HTMLElement);

    await waitFor(
      () => expect(result.current.pricing.creditLabel).toBe('本次约 30 积分（按所选模型）'),
      { timeout: 5000 },
    );
    expect(result.current.pricing.quoteState.selectedId).toBe(alternativeModel.id);
    expect(result.current.task.canSubmit).toBe(true);
  });
});

describe('去除水印页默认路径（不展开高级设置）', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    vi.mocked(loadModels).mockResolvedValue([model]);
    vi.mocked(modelsApi.quote).mockImplementation(async (_capability, modelKey) =>
      quoteFor(modelKey),
    );
  });

  /**
   * 验收条件原文：上传合法图 + 画出至少一个标注 → 主按钮可点击。
   * 未展开高级设置时选择器不渲染，报价必须仍由页面层上报。
   */
  it('上传合法图并画出标注后，浮层未展开主按钮也可点击', async () => {
    render(<WatermarkRemovePage />);

    // 浮层默认关闭：选择器不存在
    expect(screen.queryByTestId('model-picker')).toBeNull();

    await waitFor(() => expect(screen.getByTestId('tool-primary-button')).not.toBeDisabled(), {
      timeout: 5000,
    });
    expect(screen.queryByTestId('model-picker')).toBeNull();
    expect(screen.getByTestId('tool-credit-label')).toHaveTextContent('本次约 10 积分');
  });
});
