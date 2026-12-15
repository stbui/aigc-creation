import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { imageFile, renderStudioPage, stubObjectUrls } from '../../../test/studioPage';
import { HandheldProductPage } from '../page';

beforeEach(() => {
  stubObjectUrls();
});

describe('手持商品页', () => {
  it('默认智能生成，未上传时禁用；上传后提示切换为模式说明', () => {
    const { container } = renderStudioPage(<HandheldProductPage />);
    expect(screen.getByTestId('studio-submit-hint')).toHaveTextContent('请添加手持商品');
    expect(screen.getByTestId('studio-primary-button')).toBeDisabled();

    const input = container.querySelector('input[type=file]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [imageFile()] } });
    expect(screen.getByTestId('studio-primary-button')).toBeEnabled();
    expect(screen.getByTestId('studio-submit-hint')).toHaveTextContent('多姿势');

    fireEvent.click(screen.getByRole('button', { name: '手持模特库' }));
    expect(screen.getByTestId('studio-submit-hint')).toHaveTextContent('亚洲 / 欧美人种');
  });
});
