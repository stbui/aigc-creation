import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { imageFile, renderStudioPage, stubObjectUrls } from '../../../test/studioPage';
import { ModelShootPage } from '../page';

beforeEach(() => {
  stubObjectUrls();
});

describe('专属模特套拍页', () => {
  it('隐藏指定的导航和表单操作项', () => {
    renderStudioPage(<ModelShootPage />);
    expect(screen.queryByText('图片创作')).not.toBeInTheDocument();
    expect(screen.queryByText('后端能力尚未接入，本页暂不可提交')).not.toBeInTheDocument();
    expect(screen.queryByText('新建任务')).not.toBeInTheDocument();
    expect(screen.queryByText('放大编辑')).not.toBeInTheDocument();
    expect(screen.queryByText('清空')).not.toBeInTheDocument();
    expect(screen.queryByText('生成比例')).not.toBeInTheDocument();
    expect(screen.queryByText('生成设置')).not.toBeInTheDocument();
  });

  it('未上传服装时禁用生成并提示先上传商品图', () => {
    renderStudioPage(<ModelShootPage />);
    expect(screen.getByTestId('studio-primary-button')).toBeDisabled();
    expect(screen.getByTestId('studio-submit-hint')).toHaveTextContent('请先上传商品图');
  });

  it('选择上传模特图时显示单张模特上传位并纳入校验', () => {
    const { container } = renderStudioPage(<ModelShootPage />);
    fireEvent.click(screen.getByRole('button', { name: '上传模特图' }));

    expect(screen.getByText('上传模特图')).toBeInTheDocument();
    expect(screen.getByTestId('studio-primary-button')).toBeDisabled();

    const uploads = container.querySelectorAll('input[type=file]');
    fireEvent.change(uploads[0] as HTMLInputElement, {
      target: { files: [imageFile('look.png')] },
    });
    fireEvent.change(uploads[1] as HTMLInputElement, {
      target: { files: [imageFile('model.png')] },
    });
    expect(screen.getByTestId('studio-primary-button')).toBeEnabled();
  });

  it('默认机位与手势给出三组配对预览，选模特并上传后按钮启用', () => {
    const { container } = renderStudioPage(<ModelShootPage />);
    expect(screen.getByTestId('pose-combo-summary')).toHaveTextContent('共 3 组 / 每款');

    const upload = container.querySelector('input[type=file]') as HTMLInputElement;
    fireEvent.change(upload, { target: { files: [imageFile('look.png')] } });
    expect(screen.getByTestId('studio-primary-button')).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: '模特库' }));
    expect(screen.getByTestId('studio-primary-button')).toBeEnabled();
  });

  it('点击生成不会显示待接入或提交状态提示', () => {
    const { container } = renderStudioPage(<ModelShootPage />);
    const input = container.querySelector('input[type=file]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [imageFile()] } });
    fireEvent.click(screen.getByTestId('studio-primary-button'));
    expect(screen.queryByText(/未创建任务|未扣积分|待接入|后端能力/)).not.toBeInTheDocument();
  });
});
