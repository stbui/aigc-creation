import { describe, expect, it } from 'vitest';

import { OutfitFlatLay } from './outfit_flat_lay';

const base = {
  selectedItems: JSON.stringify(['top', 'bottom']),
  customItem: '',
  displayMethod: 'flat_lay',
  orientation: 'image',
  presentation: 'studio',
  lighting: 'inherit',
  outputMode: 'both',
  completion: 'standard',
  background: 'white',
  preserve: JSON.stringify(['texture', 'pattern']),
  description: '',
  caption: '',
  ratio: '1:1',
  size: '1k',
};

describe('outfit_flat_lay outputPlan', () => {
  it('按单品与输出形式展开独立任务并写入标签', () => {
    const outputs = OutfitFlatLay.outputPlan?.(base) ?? [];

    expect(outputs).toHaveLength(3);
    expect(outputs.map((output) => output.label)).toEqual(['上衣', '下装', 'OOTD 搭配拼版']);
    expect(outputs.map((output) => output.params.outputKind)).toEqual(['item', 'item', 'board']);
    expect(new Set(outputs.map((output) => output.key)).size).toBe(3);
  });

  it('未指定单品时交给 AI 自主判断并生成一个单品任务', () => {
    const params = { ...base, selectedItems: JSON.stringify([]), outputMode: 'items' };
    const outputs = OutfitFlatLay.outputPlan?.(params) ?? [];

    expect(outputs).toHaveLength(1);
    expect(outputs[0].label).toBe('AI 自主判断的单品');
  });

  it('只选拼版时只生成一张拼版图', () => {
    const outputs = OutfitFlatLay.outputPlan?.({ ...base, outputMode: 'board' }) ?? [];

    expect(outputs).toHaveLength(1);
    expect(outputs[0].label).toBe('OOTD 搭配拼版');
  });
});

describe('outfit_flat_lay prompt', () => {
  it('允许空的自定义项，并在提示词中禁止所有标志', () => {
    expect(() => OutfitFlatLay.validateParams?.({ ...base, selectedItems: JSON.stringify(['custom']), customItem: '' })).not.toThrow();

    const outputs = OutfitFlatLay.outputPlan?.({ ...base, selectedItems: JSON.stringify(['custom']), customItem: '' }) ?? [];
    const prompt = OutfitFlatLay.buildPrompt?.({ ...base, ...outputs[0].params }, 1) ?? '';
    expect(prompt).toContain('成图必须完全没有 Logo');
    expect(prompt).not.toContain('吊牌 Logo。');
  });

  it('明确输入图方向、商品保留项和文案闭集', () => {
    const outputs = OutfitFlatLay.outputPlan?.(base) ?? [];
    const prompt = OutfitFlatLay.buildPrompt({ ...base, ...outputs[0].params }, 3);

    expect(prompt).toContain('朝向依据：以上传图为准');
    expect(prompt).toContain('共有 3 张输入图');
    expect(prompt).toContain('必须保留：面料纹理、印花图案');
    expect(prompt).toContain('用户未提供配图文案');
    expect(prompt).toContain('只输出「上衣」这一件单品');
  });
});
