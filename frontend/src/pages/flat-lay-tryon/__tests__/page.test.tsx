import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { imageFile, renderStudioPage, stubObjectUrls } from '../../../test/studioPage';
import { FlatLayTryOnPage } from '../page';

beforeEach(() => {
  stubObjectUrls();
});

describe('平铺 / 人台试衣页', () => {
  it('先提示上传商品图，再提示模特参考图，最后启用', () => {
    const { container } = renderStudioPage(<FlatLayTryOnPage />);
    expect(screen.getByTestId('studio-submit-hint')).toHaveTextContent('请先上传商品图');

    const inputs = container.querySelectorAll('input[type=file]');
    fireEvent.change(inputs[0] as HTMLInputElement, {
      target: { files: [imageFile('top.png')] },
    });
    expect(screen.getByTestId('studio-submit-hint')).toHaveTextContent('请添加选择模特参考图');
    expect(screen.getByTestId('studio-primary-button')).toBeDisabled();

    fireEvent.change(inputs[2] as HTMLInputElement, {
      target: { files: [imageFile('model.png')] },
    });
    expect(screen.getByTestId('studio-primary-button')).toBeEnabled();
  });
});
