import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { imageFile, renderStudioPage, stubObjectUrls } from '../../../test/studioPage';
import { OutfitFusionPage } from '../page';

beforeEach(() => {
  stubObjectUrls();
});

describe('搭配融图页', () => {
  it('搭配图与融合描述都必填', () => {
    const { container } = renderStudioPage(<OutfitFusionPage />);
    expect(screen.getByTestId('studio-submit-hint')).toHaveTextContent('请先上传商品图');

    const input = container.querySelector('input[type=file]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [imageFile()] } });
    expect(screen.getByTestId('studio-submit-hint')).toHaveTextContent('请填写融合描述');
    expect(screen.getByTestId('studio-primary-button')).toBeDisabled();

    fireEvent.change(screen.getByLabelText('融合描述'), {
      target: { value: '身穿搭配图1的上衣' },
    });
    expect(screen.getByTestId('studio-primary-button')).toBeEnabled();
  });
});
