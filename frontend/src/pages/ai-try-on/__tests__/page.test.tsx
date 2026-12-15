import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { imageFile, renderStudioPage, stubObjectUrls } from '../../../test/studioPage';
import { AiTryOnPage } from '../page';

beforeEach(() => {
  stubObjectUrls();
});

describe('AI 试戴页', () => {
  it('默认品类包包，提示与上传标签随品类联动', () => {
    renderStudioPage(<AiTryOnPage />);
    expect(screen.getByTestId('studio-submit-hint')).toHaveTextContent('请添加上传包包商品图');

    fireEvent.click(screen.getByRole('button', { name: '帽子' }));
    expect(screen.getByTestId('studio-submit-hint')).toHaveTextContent('请添加上传帽子商品图');
    // 分区标题与上传标签同时联动，两处都要出现新品类名。
    expect(screen.getAllByText('上传帽子商品图').length).toBeGreaterThan(1);
  });

  it('上传商品图后按钮启用', () => {
    const { container } = renderStudioPage(<AiTryOnPage />);
    const input = container.querySelector('input[type=file]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [imageFile()] } });
    expect(screen.getByTestId('studio-primary-button')).toBeEnabled();
  });
});
