import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CanvasToolIntro } from '../CanvasToolIntro';

/**
 * 画布系「未上传」空态的共享组件守卫。
 *
 * 局部重绘与去水印两页此前各写一份、结构逐字相同。收成 `CanvasToolIntro` 后，
 * 这里钉住它的对外契约：演示视频不带伪造结果、e2e 锚点（`redraw-intro` /
 * `redraw-intro-video`）仍在、标题与说明可见。
 */
describe('CanvasToolIntro', () => {
  it('渲染演示视频与 e2e 锚点，不渲染任何伪造结果', () => {
    render(
      <CanvasToolIntro
        videoSrc="/static/mp4/local-redraw.mp4"
        videoPoster="/static/mp4/local-redraw-poster.jpg"
        videoLabel="局部重绘演示"
        title="局部重绘"
        desc="圈出来写描述就行"
      />,
    );

    const video = screen.getByTestId('redraw-intro-video');
    expect(video.tagName).toBe('VIDEO');
    expect(video).toHaveAttribute('src', '/static/mp4/local-redraw.mp4');
    expect(video).toHaveAttribute('aria-label', '局部重绘演示');
    expect(screen.getByTestId('redraw-intro')).toBeInTheDocument();
    expect(screen.getByText('局部重绘')).toBeInTheDocument();
    expect(screen.getByText('圈出来写描述就行')).toBeInTheDocument();
    // 演示视频 mute/loop/playsInline：空态只播演示素材，不冒充一次生成
    expect(video).toHaveAttribute('loop');
    expect(video).toHaveAttribute('playsinline');
  });

  it('外层 aria-label 可选：不传则不加', () => {
    render(
      <CanvasToolIntro
        videoSrc="/a.mp4"
        videoPoster="/a.jpg"
        videoLabel="演示"
        title="标题"
        desc="说明"
      />,
    );
    expect(screen.getByTestId('redraw-intro')).not.toHaveAttribute('aria-label');
  });

  it('传了 ariaLabel 则挂到外层', () => {
    render(
      <CanvasToolIntro
        ariaLabel="去除水印介绍"
        videoSrc="/a.mp4"
        videoPoster="/a.jpg"
        videoLabel="演示"
        title="去除水印"
        desc="说明"
      />,
    );
    expect(screen.getByTestId('redraw-intro')).toHaveAttribute('aria-label', '去除水印介绍');
  });
});
