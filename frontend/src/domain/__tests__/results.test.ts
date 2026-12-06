import { describe, expect, it } from 'vitest';

import { isRenderable, resultCompareOf, resultLikeOf } from '../generation/results';
import type { GenerationResult } from '../generation/types';

/**
 * 结果比较视图的判据。
 *
 * 锁住一条真实缺陷：对比滑块的「原图」必须是**本次提交**的原图，
 * 而不是页面上残留的上一张。条件任一不成立都必须退回普通预览。
 */

const succeeded: GenerationResult = {
  state: 'succeeded',
  media: { url: '/uploads/output-1.png', format: 'image/png' },
  outputs: [{ url: '/uploads/output-1.png', format: 'image/png' }],
};

/** 壳的 `ToolResult` 形状：字段同构，本层判据对两者都成立 */
const shellResult = { status: 'succeeded', url: '/uploads/output-1.png' };

describe('isRenderable', () => {
  it('成功且有地址才算可展示（同时也接受壳的 ToolResult 形状）', () => {
    expect(isRenderable({ status: 'succeeded', url: '/uploads/a.png' })).toBe(true);
    expect(isRenderable({ status: 'succeeded', url: '/uploads/pic.png' })).toBe(true);
    expect(isRenderable(null)).toBe(false);
    expect(isRenderable({ status: 'failed', url: '/uploads/a.png' })).toBe(false);
    expect(isRenderable({ status: 'succeeded' })).toBe(false);
    expect(isRenderable({ status: 'succeeded', url: '' })).toBe(false);
  });
});

describe('resultCompareOf', () => {
  it('结果可展示且有原图时给出对比', () => {
    expect(resultCompareOf(shellResult, '/uploads/source.png')).toEqual({
      beforeUrl: '/uploads/source.png',
    });
  });

  it('领域视图需要先经 resultLikeOf 落到 url 字段', () => {
    expect(resultCompareOf(resultLikeOf(succeeded), '/uploads/source.png')).toEqual({
      beforeUrl: '/uploads/source.png',
    });
  });

  it('resultLikeOf 把非成功态统一映射成 failed（与 poll.ts 口径一致）', () => {
    expect(resultLikeOf(null)).toBeNull();
    expect(resultLikeOf(succeeded)).toEqual({
      status: 'succeeded',
      url: '/uploads/output-1.png',
    });
    expect(resultLikeOf({ ...succeeded, state: 'cancelled' })).toEqual({
      status: 'failed',
      url: '/uploads/output-1.png',
    });
  });

  it('带标签时透传', () => {
    expect(
      resultCompareOf(
        { status: 'succeeded', url: '/uploads/output-1.png' },
        '/uploads/source.png',
        { beforeLabel: '参考图片', afterLabel: '精修结果' },
      ),
    ).toEqual({
      beforeUrl: '/uploads/source.png',
      beforeLabel: '参考图片',
      afterLabel: '精修结果',
    });
  });

  it('没有原图时不对比（避免拿上一张图拼画面）', () => {
    expect(resultCompareOf(shellResult, '')).toBeUndefined();
    expect(resultCompareOf(shellResult, null)).toBeUndefined();
    expect(resultCompareOf(shellResult, undefined)).toBeUndefined();
  });

  it('结果失败 / 无地址时不对比', () => {
    expect(
      resultCompareOf({ status: 'failed', url: '/uploads/a.png' }, '/uploads/source.png'),
    ).toBeUndefined();
    expect(resultCompareOf(null, '/uploads/source.png')).toBeUndefined();
  });
});
