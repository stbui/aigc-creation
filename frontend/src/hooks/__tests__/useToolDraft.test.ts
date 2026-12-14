import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useGenerationSettings } from '../useGenerationSettings';
import { useSelected, useSelection } from '../useSelection';
import { useToolDraft } from '../useToolDraft';

describe('创作工具草稿', () => {
  it('同批多选读取最新值，保留旧快照并隔离页面实例', () => {
    const useInputs = () => useToolDraft(() => ({ ids: [] as string[], count: 1 }));
    const first = renderHook(useInputs);
    const second = renderHook(useInputs);
    const [snapshot, update, read] = first.result.current;
    act(() => {
      update.ids((ids) => [...ids, 'a']);
      update.ids((ids) => [...ids, 'b']);
      expect(read().ids).toEqual(['a', 'b']);
    });
    expect(first.result.current[0]).toEqual({ ids: ['a', 'b'], count: 1 });
    expect(first.result.current[1]).toBe(update);
    expect(snapshot.ids).toEqual([]);
    expect(second.result.current[0].ids).toEqual([]);
  });

  it('切换平台时保留手选比例，历史回填后保护缺失字段', () => {
    const { result } = renderHook(() => useGenerationSettings({
      defaultRatio: '1:1',
      defaultResolution: '1k',
      specOf: (platform) => ({ ratio: '3:4', size: platform === 'a' ? '2k' : '4k' }),
    }));
    act(() => {
      result.current.changeRatio('16:9');
      result.current.changePlatform('a');
    });
    expect(result.current).toMatchObject({ ratio: '16:9', resolution: '2k' });
    act(() => {
      result.current.applySnapshot({ ratio: '9:16' });
      result.current.changePlatform('b');
    });
    expect(result.current).toMatchObject({ ratio: '9:16', resolution: '2k' });
  });
});

describe('Zustand 细粒度订阅', () => {
  it('编辑未订阅字段时保留渲染结果', () => {
    const { result } = renderHook(() => useToolDraft(
      () => ({ prompt: '', ratio: '1:1' }),
      (state) => state.ratio,
    ));
    const before = result.current;
    act(() => before[1].prompt('日出'));
    expect(result.current).toBe(before);
    expect(before[2]().prompt).toBe('日出');
    act(() => before[1].ratio('3:4'));
    expect(result.current[0]).toBe('3:4');
  });

  it('勾选其他卡片时跳过当前卡片的渲染', () => {
    const { result } = renderHook(() => {
      const selection = useSelection();
      return { selection, checked: useSelected(selection, 'a') };
    });
    const before = result.current;
    act(() => before.selection.toggle('b'));
    expect(result.current).toBe(before);
    act(() => before.selection.toggle('a'));
    expect(result.current.checked).toBe(true);
    act(() => before.selection.clear());
    expect(result.current.checked).toBe(false);
  });
});
