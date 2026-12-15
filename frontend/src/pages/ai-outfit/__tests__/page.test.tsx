import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { imageFile, renderStudioPage, stubObjectUrls } from '../../../test/studioPage';
import { AiOutfitPage } from '../page';

beforeEach(() => {
  stubObjectUrls();
});

describe('AI 智能搭配页', () => {
  it('未上传单品图时禁用生成并给出完整提示', () => {
    renderStudioPage(<AiOutfitPage />);
    expect(screen.getByTestId('studio-primary-button')).toBeDisabled();
    expect(screen.getByTestId('studio-submit-hint')).toHaveTextContent('请先上传商品图');
  });

  it('默认 3 张，上传单品图后按钮启用且显示 33 积分', () => {
    const { container } = renderStudioPage(<AiOutfitPage />);
    expect(screen.getByTestId('studio-primary-button')).toHaveTextContent('开始生成 3 张');
    const input = container.querySelector('input[type=file]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [imageFile()] } });
    expect(screen.getByTestId('studio-primary-button')).toBeEnabled();
    expect(screen.getByTestId('studio-credit-label')).toHaveTextContent('33 积分');
  });
});
