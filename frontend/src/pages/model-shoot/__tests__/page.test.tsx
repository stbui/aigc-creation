import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { imageFile, renderStudioPage, stubObjectUrls } from '../../../test/studioPage';
import { ModelShootPage } from '../page';

beforeEach(() => {
  stubObjectUrls();
});

describe('专属模特套拍页', () => {
  it('未上传服装时禁用生成并提示先上传商品图', () => {
    renderStudioPage(<ModelShootPage />);
    expect(screen.getByTestId('studio-primary-button')).toBeDisabled();
    expect(screen.getByTestId('studio-submit-hint')).toHaveTextContent('请先上传商品图');
  });

  it('默认机位与手势给出组合预览，上传后按钮启用', () => {
    const { container } = renderStudioPage(<ModelShootPage />);
    expect(screen.getByTestId('pose-combo-summary')).toHaveTextContent('共 1 组 / 每款');

    const input = container.querySelector('input[type=file]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [imageFile('look.png')] } });
    expect(screen.getByTestId('studio-primary-button')).toBeEnabled();
  });

  it('点击生成只说明后端待接入，不出现任务或扣费结果', () => {
    const { container } = renderStudioPage(<ModelShootPage />);
    const input = container.querySelector('input[type=file]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [imageFile()] } });
    fireEvent.click(screen.getByTestId('studio-primary-button'));
    expect(screen.getByText(/本次未创建任务、未扣积分/)).toBeInTheDocument();
  });
});
