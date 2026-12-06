import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * 产品精修控制器（页面迁移的**代表性用例**）。
 *
 * 这里锁住的不是 UI，而是迁移时要保住的三个语义：
 *   1. 结果比较只使用**本次提交**的原图（换图 / 历史复用后不得拿旧原图比对）；
 *   2. 结果标签跟当前选中的 mode 走，未知 mode 不显示英文 key；
 *   3. 提交参数与迁移前逐字段一致（mode / note / templateCode / ratio / size）。
 *
 * `useToolTask` 用替身：它的幂等键、轮询与退款提示由既有测试覆盖，本文件
 * 只验证本页控制器如何**使用**它。
 */

const mocks = vi.hoisted(() => ({
  run: vi.fn(),
  setResult: vi.fn(),
  invalidate: vi.fn(),
  state: {
    submitting: false,
    result: null as null | { status: string; url?: string },
  },
  assets: [{ id: 'asset-1', url: '/uploads/source-new.png', name: 'new.png' }],
}));

vi.mock('../../../hooks/useToolTask', () => ({
  useToolTask: () => ({
    submitting: mocks.state.submitting,
    result: mocks.state.result,
    setResult: mocks.setResult,
    run: mocks.run,
    invalidate: mocks.invalidate,
  }),
}));

import { useRetouchController } from '../hooks';
import { DEFAULT_MODE, MODE_LABEL, MODE_TO_TEMPLATE } from '../constants';
import { modeLabelOf, retouchPayload } from '../utils';

const settings = { ratio: 'original', resolution: '1k' };

beforeEach(() => {
  mocks.state.submitting = false;
  mocks.state.result = null;
  mocks.run.mockReset().mockResolvedValue(undefined);
  mocks.setResult.mockReset();
  mocks.invalidate.mockReset();
});

describe('提交参数（与迁移前的 payload 逐字段一致）', () => {
  it('mode / note / templateCode 同时下发，note 前后空格被裁掉', () => {
    expect(retouchPayload('texture', '  加点光泽  ', settings)).toEqual({
      mode: 'texture',
      note: '加点光泽',
      templateCode: MODE_TO_TEMPLATE.texture,
      additionalRequirement: '加点光泽',
      ratio: 'original',
      size: '1k',
    });
  });

  it('改过比例时才带 imageRatio，原比例不带', () => {
    expect(retouchPayload('clarity', '', { ratio: '1:1', resolution: '2k' })).toMatchObject({
      imageRatio: '1:1',
      ratio: '1:1',
      size: '2k',
    });
    expect(retouchPayload('clarity', '', settings)).not.toHaveProperty('imageRatio');
  });

  it('模板码只由 mode 决定，六个模式全覆盖', () => {
    for (const [mode, template] of Object.entries(MODE_TO_TEMPLATE)) {
      expect(retouchPayload(mode, '', settings).templateCode).toBe(template);
    }
  });
});

describe('结果标签', () => {
  it('默认模式取选项表第一项，标签是它的中文名', () => {
    expect(DEFAULT_MODE).toBe('comprehensive');
    expect(modeLabelOf(DEFAULT_MODE)).toBe(MODE_LABEL.comprehensive);
  });

  it('未知模式返回 undefined（不把英文 key 当角标）', () => {
    expect(modeLabelOf('not-a-mode')).toBeUndefined();
  });

  it('控制器结果标签跟当前 mode 走', () => {
    const { result } = renderHook(() => useRetouchController());
    expect(result.current.resultTag).toBe('综合精修');
    act(() => result.current.setMode('material'));
    expect(result.current.resultTag).toBe('材质强化');
  });
});

describe('结果比较视图', () => {
  it('没有结果时不出现对比', () => {
    const { result } = renderHook(() => useRetouchController());
    expect(result.current.resultCompare).toBeUndefined();
  });

  it('成功结果 + 本次原图 → 给出前后标签', () => {
    mocks.state.result = { status: 'succeeded', url: '/uploads/out-1.png' };
    const { result } = renderHook(() => useRetouchController());
    act(() => {
      void result.current.submit(mocks.assets, settings);
    });
    expect(result.current.resultCompare).toEqual({
      beforeUrl: '/uploads/source-new.png',
      beforeLabel: '参考图片',
      afterLabel: '精修结果',
    });
  });

  it('提交时换了图，比较用的是新图（不是首次提交的旧图）', () => {
    mocks.state.result = { status: 'succeeded', url: '/uploads/out-1.png' };
    const { result } = renderHook(() => useRetouchController());
    act(() => {
      void result.current.submit(
        [{ id: 'a', url: '/uploads/first.png', name: 'a.png' }],
        settings,
      );
    });
    act(() => {
      void result.current.submit(mocks.assets, settings);
    });
    expect(result.current.resultCompare?.beforeUrl).toBe('/uploads/source-new.png');
  });

  it('换图时清掉提交快照，旧结果不再与旧原图配对', () => {
    mocks.state.result = { status: 'succeeded', url: '/uploads/out-1.png' };
    const { result } = renderHook(() => useRetouchController());
    act(() => {
      void result.current.submit(mocks.assets, settings);
    });
    expect(result.current.resultCompare).toBeDefined();
    act(() => result.current.clearSourceSnapshot());
    expect(result.current.resultCompare).toBeUndefined();
  });

  it('历史复用清空原图快照，避免拿旧图对新结果', () => {
    mocks.state.result = { status: 'succeeded', url: '/uploads/out-1.png' };
    const { result } = renderHook(() => useRetouchController());
    act(() => {
      void result.current.submit(mocks.assets, settings);
    });
    act(() => {
      result.current.handleHistoryReuse();
    });
    expect(result.current.resultCompare).toBeUndefined();
    expect(mocks.setResult).toHaveBeenCalledWith(null);
  });

  it('失败结果不出对比', () => {
    mocks.state.result = { status: 'failed' };
    const { result } = renderHook(() => useRetouchController());
    act(() => {
      void result.current.submit(mocks.assets, settings);
    });
    expect(result.current.resultCompare).toBeUndefined();
  });

  it('成功但没有本次原图（直接复用历史结果）时不对比', () => {
    mocks.state.result = { status: 'succeeded', url: '/uploads/out-1.png' };
    const { result } = renderHook(() => useRetouchController());
    expect(result.current.resultCompare).toBeUndefined();
  });
});

describe('表单草稿与提交', () => {
  it('切换模式与备注后，提交参数跟着走', () => {
    const { result } = renderHook(() => useRetouchController());
    act(() => {
      result.current.setMode('material');
      result.current.setNote('材质强化一下');
    });
    act(() => {
      void result.current.submit(mocks.assets, settings);
    });
    expect(mocks.run).toHaveBeenCalledWith(
      mocks.assets,
      expect.objectContaining({ mode: 'material', note: '材质强化一下' }),
    );
  });

  it('提交只调用一次 run，并传当前输入', () => {
    const { result } = renderHook(() => useRetouchController());
    act(() => {
      void result.current.submit(mocks.assets, settings);
    });
    expect(mocks.run).toHaveBeenCalledTimes(1);
    expect(mocks.run.mock.calls[0][0]).toEqual(mocks.assets);
  });

  it('高级设置从调用点透传，控制器不自己持状态', () => {
    const { result } = renderHook(() => useRetouchController());
    act(() => {
      void result.current.submit(mocks.assets, { ratio: '1:1', resolution: '2k' });
    });
    expect(mocks.run).toHaveBeenCalledWith(
      mocks.assets,
      expect.objectContaining({ imageRatio: '1:1', ratio: '1:1', size: '2k' }),
    );
  });

  it('invalidate 原样透出，供页面换图时清结果', () => {
    const { result } = renderHook(() => useRetouchController());
    act(() => result.current.invalidate());
    expect(mocks.invalidate).toHaveBeenCalledTimes(1);
  });
});
