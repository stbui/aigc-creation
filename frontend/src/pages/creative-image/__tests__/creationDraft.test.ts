import { describe, expect, it } from 'vitest';

import { createCreationDraft } from '../hooks';

describe('自由创作草稿', () => {
  it('每个工作台独立初始化提示词、比例和画质', () => {
    const first = createCreationDraft();
    const second = createCreationDraft();
    first.getState().setPrompt('日出');
    first.getState().setRatio('16:9');
    first.getState().setResolution('2k');

    expect(second.getState()).toMatchObject({ prompt: '', ratio: '1:1', resolution: '1k' });
  });

  it('回填和后续编辑保留其他参数，已读取的提交快照独立于新输入', () => {
    const draft = createCreationDraft();
    const { setPrompt, setRatio, setResolution } = draft.getState();
    setRatio('16:9');
    setResolution('2k');
    setPrompt('日出');
    const submitted = draft.getState();
    setPrompt('海上日出');

    expect(submitted).toMatchObject({ prompt: '日出', ratio: '16:9', resolution: '2k' });
    expect(draft.getState()).toMatchObject({ prompt: '海上日出', ratio: '16:9', resolution: '2k' });
  });
});
