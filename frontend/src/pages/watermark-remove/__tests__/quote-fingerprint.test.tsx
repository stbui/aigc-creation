import { act, render, renderHook, waitFor } from '@testing-library/react';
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

vi.mock('../../../context/AuthContext', () => ({ useAuth: () => ({ token: null }) }));
vi.mock('../../../hooks/useCapabilityRuntime', () => ({
  useCapabilityRuntime: () => ({ blocked: false, reason: null }),
}));
vi.mock('../../../hooks/useCreditLabel', () => ({
  useCreditLabel: () => undefined,
  useCreditCost: () => 10,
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
    library: { open: false },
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
    regions: [],
    onState: vi.fn(),
    onRemoveRegion: vi.fn(),
    onZoomIn: vi.fn(),
    onZoomOut: vi.fn(),
    reset: vi.fn(),
    clear: vi.fn(),
  }),
}));

import { loadModels, type PublicModelGroup, quoteFingerprintOf } from '../../../lib/models';
import { ModelPicker } from '../components';
import { useWatermarkRemove } from '../hooks';

/**
 * Item 89 回归：去除水印页主按钮曾被永久禁用。
 *
 * 根因是两处各写一份「报价指纹」：`ModelPicker` 上报
 * `${capability}:${selectedId}:${optionsKey}`，而页面判据自造
 * `${selectedModelId}:${JSON.stringify(options)}` —— 两个字符串永不相等，
 * `quoteReady` 恒为 false，`canSubmit` 恒为 false，按钮灰着且没有任何提示。
 *
 * 约束：报价指纹只能由 `lib/models` 的 `quoteFingerprintOf` 拼出；页面判据与
 * 选择器上报必须逐字相等。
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
    inputs: { image: { min: 1, max: 1 } },
  },
  supplyCount: 1,
};

const UPLOAD_SPEC = { title: '上传图片', required: true, max: 1, hint: '' };

const INITIAL_OPTIONS = { ratio: 'original', resolution: '1k' };

describe('去除水印报价指纹', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('选择器上报的指纹与页面判据相等时 quoteReady 与 canSubmit 均为 true', async () => {
    const { result } = renderHook(() => useWatermarkRemove(UPLOAD_SPEC));

    // 模型目录解析出默认模型
    act(() => result.current.pricing.onModelChange(model));
    // 用户选好参数但报价尚未返回：仍禁用
    expect(result.current.task.canSubmit).toBe(false);

    act(() => {
      result.current.pricing.onModelQuoteChange(10);
      result.current.pricing.onQuoteFingerprintChange(
        quoteFingerprintOf(CAPABILITY, model.id, INITIAL_OPTIONS),
      );
    });

    await waitFor(() => expect(result.current.task.canSubmit).toBe(true));
  });

  it('参数已改但新报价未回来时禁用（旧指纹不再匹配）', async () => {
    const { result } = renderHook(() => useWatermarkRemove(UPLOAD_SPEC));

    act(() => result.current.pricing.onModelChange(model));
    act(() => {
      result.current.pricing.onModelQuoteChange(10);
      result.current.pricing.onQuoteFingerprintChange(
        quoteFingerprintOf(CAPABILITY, model.id, INITIAL_OPTIONS),
      );
    });
    await waitFor(() => expect(result.current.task.canSubmit).toBe(true));

    act(() => result.current.pricing.setResolution('2k'));

    expect(result.current.task.canSubmit).toBe(false);
  });

  it('模型不可用时即使指纹一致也禁用', async () => {
    const { result } = renderHook(() => useWatermarkRemove(UPLOAD_SPEC));

    act(() => result.current.pricing.onModelChange({ ...model, available: false }));
    act(() => {
      result.current.pricing.onModelQuoteChange(10);
      result.current.pricing.onQuoteFingerprintChange(
        quoteFingerprintOf(CAPABILITY, model.id, INITIAL_OPTIONS),
      );
    });

    expect(result.current.task.canSubmit).toBe(false);
  });

  it('报价参数对象由页面统一提供，选择器复用同一份', () => {
    const { result } = renderHook(() => useWatermarkRemove(UPLOAD_SPEC));

    expect(result.current.pricing.quoteOptions).toEqual(INITIAL_OPTIONS);
  });

  it('真实 ModelPicker 上报的指纹与页面判据逐字相等（同一份 options）', async () => {
    vi.mocked(loadModels).mockResolvedValue([model]);
    const { result } = renderHook(() => useWatermarkRemove(UPLOAD_SPEC));
    const reported: string[] = [];

    render(
      <ModelPicker
        capability={CAPABILITY}
        options={result.current.pricing.quoteOptions}
        onQuoteFingerprintChange={(fingerprint) => reported.push(fingerprint)}
      />,
    );

    // 选择器按目录默认模型上报；页面判据必须得到同一个串
    await waitFor(() =>
      expect(reported[reported.length - 1]).toBe(
        quoteFingerprintOf(CAPABILITY, model.id, INITIAL_OPTIONS),
      ),
    );
  });
});
