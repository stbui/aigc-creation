import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';

/** 创作表单页测试的公共外壳：路由上下文 + object URL 桩。 */

export function stubObjectUrls(): void {
  Object.assign(URL, {
    createObjectURL: vi.fn(() => 'blob:mock'),
    revokeObjectURL: vi.fn(),
  });
}

export function renderStudioPage(ui: ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

export function imageFile(name = 'product.png'): File {
  return new File(['x'], name, { type: 'image/png' });
}
