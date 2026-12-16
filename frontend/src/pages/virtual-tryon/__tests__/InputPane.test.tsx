import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { DEFAULT_FORM } from '../constants';
import type { VirtualTryonController } from '../hooks';
import { InputPane } from '../InputPane';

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
    ai: { writing: null, writeBrief: vi.fn(), writeModel: vi.fn() },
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

  it('摄影控制补充标题说明并提供结构保真复选框', () => {
    render(<InputPane controller={controllerOf()} />);

    expect(
      screen.getByText('专业摄影控制（机位 / 景别 / 布光 / 镜头 / 景深 / 背景）'),
    ).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: '人物 / 商品结构保真' })).toBeInTheDocument();
    expect(screen.queryByText('生成格式')).not.toBeInTheDocument();
    expect(screen.queryByText('0/2000')).not.toBeInTheDocument();
    expect(screen.getByTestId('tool-primary-button')).toBeDisabled();
    expect(screen.queryByText(/能力尚未接入/)).not.toBeInTheDocument();
  });

  it('参考模特模式缺图时给出必填错误', () => {
    render(
      <InputPane
        controller={controllerOf({
          form: { ...DEFAULT_FORM, mode: 'reference' },
          errors: { reference: '参考模特模式需要上传 1 张模特参考图' },
        })}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      '参考模特模式需要上传 1 张模特参考图',
    );
  });
});

