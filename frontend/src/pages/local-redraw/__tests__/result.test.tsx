import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { LocalRedrawResult } from '../Result';

const source = { id: 'source-1', url: '/uploads/source.png', name: 'source.png' };

function resultProps() {
  return {
    title: '局部重绘',
    desc: '重绘局部',
    emptyDesc: '上传图片并标注区域后，重绘结果将在此处展示',
    capability: 'local_redraw',
    submitting: false,
    results: [],
    images: [source],
    generatingAspect: 1,
    sourcePane: <div data-testid="source-pane">标注画布</div>,
    onPreview: vi.fn(),
    onRegenerate: vi.fn(),
    onReannotate: vi.fn(),
  };
}

describe('LocalRedrawResult', () => {
  it('尚未出结果时保留标注画布，提交中也不替换成生成骨架', () => {
    render(<LocalRedrawResult {...resultProps()} submitting />);

    expect(screen.getByTestId('source-pane')).toBeInTheDocument();
    expect(screen.queryByTestId('tool-result-generating')).not.toBeInTheDocument();
  });

  it('成功结果展示原图与重绘结果的对比，并保留两个后续入口', () => {
    render(
      <LocalRedrawResult
        {...resultProps()}
        results={[
          {
            status: 'succeeded',
            url: '/uploads/redraw.png',
            assetId: 'result-1',
            width: 240,
            height: 160,
          },
        ]}
      />,
    );

    expect(
      screen.getByRole('slider', { name: '调整原图与结果图的对比位置' }),
    ).toBeInTheDocument();
    expect(screen.getByAltText('原图')).toBeInTheDocument();
    expect(screen.getByAltText('重绘后')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '重新标注' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '重新生成' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '下载局部重绘结果' })).toBeInTheDocument();
  });

  it('失败结果如实展示失败原因，不渲染画布对比', () => {
    render(
      <LocalRedrawResult
        {...resultProps()}
        results={[{ status: 'failed', errorCode: '42204' }]}
      />,
    );

    expect(screen.getByText('生成失败')).toBeInTheDocument();
    expect(
      screen.getByText('暂无可用模型通道，本次未生成图片（积分已退回）'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('slider', { name: '调整原图与结果图的对比位置' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '重新标注' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '重新生成' })).toBeInTheDocument();
  });
});
