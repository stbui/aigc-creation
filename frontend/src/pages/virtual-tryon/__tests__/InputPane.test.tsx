import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { DEFAULT_FORM } from '../constants';
import type { VirtualTryonController } from '../hooks';
import { InputPane } from '../InputPane';

vi.mock('../../../components/ModelPicker', () => ({
  ModelPicker: () => <div data-testid="model-picker-slot" />,
}));

vi.mock('../../../context/AuthContext', () => ({
  useAuth: () => ({ token: null, openLogin: vi.fn() }),
}));

function uploadStub() {
  return {
    images: [],
    uploading: false,
    uploadFiles: vi.fn(),
    removeImage: vi.fn(),
    moveImage: vi.fn(),
    replaceImage: vi.fn(),
    replaceImages: vi.fn(),
    clearImages: vi.fn(),
    library: {
      open: false,
      loading: false,
      items: [],
      error: null,
      openLibrary: vi.fn(),
      closeLibrary: vi.fn(),
      pick: vi.fn(),
    },
    mobile: {
      open: false,
      openMobile: vi.fn(),
      closeMobile: vi.fn(),
      addAssets: vi.fn(),
    },
  };
}

function controllerOf(overrides: Partial<VirtualTryonController> = {}) {
  const setField = { mode: vi.fn() };
  return {
    form: DEFAULT_FORM,
    setField,
    product: uploadStub(),
    reference: uploadStub(),
    errors: {},
    capability: { loading: false, blocked: false, missing: false, reason: null },
    creditLabel: null,
    hint: undefined,
    onSubmit: vi.fn(),
    ai: { writing: null, writeBrief: vi.fn(), writeModel: vi.fn() },
    onModelQuoteChange: vi.fn(),
    summary: [],
    ...overrides,
  } as unknown as VirtualTryonController & { setField: { mode: ReturnType<typeof vi.fn> } };
}

describe('万物上身输入区', () => {
  it('商品图与模特参考图是两块独立的上传区', () => {
    const { rerender } = render(<InputPane controller={controllerOf()} />);

    expect(screen.getByText('上传商品图')).toBeInTheDocument();
    expect(screen.queryByText('上传模特参考图')).not.toBeInTheDocument();
    expect(document.querySelector('[data-role="product-upload"]')).not.toBeNull();

    rerender(
      <InputPane
        controller={controllerOf({ form: { ...DEFAULT_FORM, mode: 'reference' } })}
      />,
    );

    expect(screen.getByText('上传商品图')).toBeInTheDocument();
    expect(screen.getByText('上传模特参考图')).toBeInTheDocument();
    expect(document.querySelector('[data-role="reference-upload"]')).not.toBeNull();
  });

  it('切换参考模特模式会更新表单 mode', () => {
    const controller = controllerOf();
    render(<InputPane controller={controller} />);

    fireEvent.click(screen.getByTestId('mode-reference'));

    expect(controller.setField.mode).toHaveBeenCalledWith('reference');
  });

  it('能力缺失时显示说明并禁用提交', () => {
    render(
      <InputPane
        controller={controllerOf({
          capability: { loading: false, blocked: false, missing: true, reason: null },
          hint: '万物上身能力尚未接入：当前可配置参数，暂不可提交生成',
          creditLabel: '计费待后端接入',
        })}
      />,
    );

    expect(screen.getByTestId('capability-missing-note')).toBeInTheDocument();
    expect(screen.getByText('计费待后端接入')).toBeInTheDocument();
    expect(screen.getByTestId('tool-primary-button')).toBeDisabled();
  });

  it('参考模特模式缺图时给出必填错误', () => {
    render(
      <InputPane
        controller={controllerOf({
          form: { ...DEFAULT_FORM, mode: 'reference' },
          errors: { reference: '参考模特模式需要上传 1 张模特参考图' },
          hint: '参考模特模式需要上传 1 张模特参考图',
        })}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      '参考模特模式需要上传 1 张模特参考图',
    );
    expect(screen.getByTestId('tool-primary-button')).toBeDisabled();
  });
});

