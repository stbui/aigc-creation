import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { imageFile, renderStudioPage, stubObjectUrls } from '../../../test/studioPage';
import { ModelImagePage } from '../page';

beforeEach(() => {
  stubObjectUrls();
});

describe('模特图生图页', () => {
  it('参考图与文本描述都是必填', () => {
    const { container } = renderStudioPage(<ModelImagePage />);
    const input = container.querySelector('input[type=file]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [imageFile()] } });
    expect(screen.getByTestId('studio-primary-button')).toBeDisabled();
    expect(screen.getByTestId('studio-submit-hint')).toHaveTextContent('请填写文本描述');

    fireEvent.change(screen.getByLabelText('文本描述'), { target: { value: '以图1为主体' } });
    expect(screen.getByTestId('studio-primary-button')).toBeEnabled();
  });
});
