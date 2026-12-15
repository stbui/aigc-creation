import { describe, expect, it } from 'vitest';
import { EndorsementImage } from './endorsement_image';

describe('endorsement_image capability', () => {
  it('splits the requested quantity into independently billed outputs', () => {
    const outputs = EndorsementImage.outputPlan?.({ quantity: 3 }) ?? [];
    expect(outputs).toHaveLength(3);
    expect(outputs.map((output) => output.params.outputIndex)).toEqual([1, 2, 3]);
  });

  it('keeps product references and optional person reference semantically separate', () => {
    const prompt = EndorsementImage.buildPrompt(
      {
        productType: 'electronics',
        interaction: 'using',
        persona: 'authentic',
        scene: 'home',
        layout: 'center',
        ethnicity: 'asian',
        gender: 'female',
        age: 'adult',
        focus: 'product',
        market: 'mainland',
        personReferenceCount: 1,
        outputIndex: 1,
      },
      3,
    );

    expect(prompt).toContain('商品参考图共 2 张');
    expect(prompt).toContain('最后 1 张是人物 / 姿势参考图');
    expect(prompt).toContain('商品外形、结构、材质、颜色、纹理、尺寸比例、包装与 LOGO 均保持一致');
    expect(prompt).toContain('不能把人物参考图里的商品带入画面');
  });

  it('rejects an invalid quantity', () => {
    expect(() => EndorsementImage.validateParams?.({ quantity: 5, personReferenceCount: 0 })).toThrow(
      '生成套数必须是 1 到 4 之间的整数',
    );
  });
});
