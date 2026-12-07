import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { WorksCountBar } from '../CountBar';

/**
 * 计数行口径（Item 88 A）。
 *
 * 首屏曾显示「50 张作品 / 还有 43 个」，服务端 `total=67`：计数只数已加载页里
 * 带 `outputAsset` 的任务，未加载的 17 条漏掉了，用户会把 50 与 43 相加读成 93。
 * 现在主计数按页签数已加载作品，并额外标注「已加载 X / 共 total 个」。
 */
describe('WorksCountBar', () => {
  it('没加载完时同时给出当前页签作品数与「已加载 X / 共 total 个」', () => {
    render(
      <WorksCountBar
        total={67}
        loadedTaskCount={50}
        loadedWorksCount={50}
        pendingCount={0}
        video={false}
        filtered={false}
      />,
    );
    const row = screen.getByTestId('works-count-row');
    expect(row).toHaveTextContent('50 张作品');
    expect(row).toHaveTextContent('已加载 50 / 共 67 个');
  });

  it('全部加载后不再附加进度说明', () => {
    render(
      <WorksCountBar
        total={67}
        loadedTaskCount={67}
        loadedWorksCount={67}
        pendingCount={0}
        video={false}
        filtered={false}
      />,
    );
    const row = screen.getByTestId('works-count-row');
    expect(row).toHaveTextContent('67 张作品');
    expect(row).not.toHaveTextContent('共 67 个');
  });

  it('筛选生效时不拿总数冒充视图结果，只报已加载真实计数', () => {
    render(
      <WorksCountBar
        total={67}
        loadedTaskCount={50}
        loadedWorksCount={4}
        pendingCount={1}
        video={false}
        filtered
      />,
    );
    const row = screen.getByTestId('works-count-row');
    expect(row).toHaveTextContent('4 张作品');
    expect(row).toHaveTextContent('另有 1 个生成中任务');
    expect(row).not.toHaveTextContent('共 67 个');
  });

  it('视频页签用「个视频」单位，主计数不混入图片', () => {
    render(
      <WorksCountBar
        total={10}
        loadedTaskCount={10}
        loadedWorksCount={3}
        pendingCount={0}
        video
        filtered={false}
      />,
    );
    expect(screen.getByTestId('works-count-row')).toHaveTextContent('3 个视频');
  });
});
