import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { RotateAnglePage } from '../page';

const { runtimeLabel } = vi.hoisted(() => ({ runtimeLabel: 'AVIF / PNG' }));

vi.mock('../../../context/AuthContext', () => ({
  useAuth: () => ({ token: null }),
}));

vi.mock('../../../context/UploadLimitsContext', () => ({
  useUploadLimits: () => ({ allowedLabel: runtimeLabel }),
}));

vi.mock('../../../ui', () => ({
  useApp: () => ({
    message: { warning: vi.fn(), error: vi.fn(), success: vi.fn(), info: vi.fn() },
    modal: { confirm: vi.fn() },
  }),
}));

vi.mock('../../../hooks/useCapabilityRuntime', () => ({
  useCapabilityRuntime: () => ({ blocked: false, reason: '' }),
}));

vi.mock('../../../hooks/useCreditLabel', () => ({
  useCreditLabel: () => null,
}));

vi.mock('../../../hooks/useToolTask', () => ({
  useToolTask: () => ({
    submitting: false,
    result: null,
    setResult: vi.fn(),
    run: vi.fn(),
    invalidate: vi.fn(),
  }),
}));

vi.mock('../../../hooks/useToolHistory', () => ({
  useToolHistory: () => ({ tasks: [], loading: false, error: null, retry: vi.fn() }),
}));

vi.mock('../../../hooks/useToolUploadSlots', () => ({
  useToolUploadSlots: () => ({
    allowedAccept: 'image/*',
    images: [],
    uploading: false,
    mobileOpen: false,
    setMobileOpen: vi.fn(),
    library: {
      open: false,
      loading: false,
      items: [],
      error: null,
      openLibrary: vi.fn(),
      closeLibrary: vi.fn(),
    },
    pickFromLibrary: vi.fn(),
    uploadFiles: vi.fn(),
    removeImage: vi.fn(),
    addMobileAssets: vi.fn(),
    reuseHistoryTask: vi.fn(),
  }),
}));

vi.mock('../components', () => ({
  PRODUCT_TOOL_DROPZONE: '',
  PRODUCT_TOOL_PAGE: '',
  SplitPanel: ({
    pane,
    trailing,
    overlays,
    children,
  }: {
    pane?: React.ReactNode;
    trailing?: React.ReactNode;
    overlays?: React.ReactNode;
    children?: React.ReactNode;
  }) => (
    <>
      {pane}
      {children}
      {trailing}
      {overlays}
    </>
  ),
  AssetLibraryModal: () => null,
  ImageLightbox: () => null,
  MobileUploadModal: () => null,
  ToolResultPane: () => null,
  ToolHistoryPane: () => null,
  ToolHistoryGrid: () => null,
  HP_HISTORY_PANE: '',
  Tabs: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  TabsContent: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  TabsList: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  TabsTrigger: ({ children }: { children?: React.ReactNode }) => <button>{children}</button>,
  ToolTrailingContext: { Provider: ({ children }: { children?: React.ReactNode }) => children },
  productSourcePane: () => null,
}));

vi.mock('../Left', () => ({
  RotateAngleLeft: ({ controller }: { controller: { upload: { hint?: string } } }) => (
    <div data-testid="upload-hint">{controller.upload.hint}</div>
  ),
}));

describe('rotate-angle upload hint', () => {
  it('使用运行时 allowedLabel 而不是固定格式列表', () => {
    render(<RotateAnglePage />);
    const hint = screen.getByTestId('upload-hint').textContent ?? '';
    expect(hint).toContain(runtimeLabel);
    expect(hint).toContain('最多 1 张');
    expect(hint).not.toContain('JPG');
  });
});
