import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { auditNamedImports, PROJECT_ROOT } from '../../../test/namedImportAudit';
import { DEFAULT_FORM } from '../constants';
import {
  clampCount,
  quoteLabelOf,
  summaryOf,
  validateVirtualTryon,
  type ValidationInput,
} from '../utils';

/**
 * 万物上身页面的具名导入对账与纯逻辑用例。
 *
 * 多文件目录写错一个具名导入不会在转译期报错，只会在浏览器里变成
 * undefined，所以沿用 src/test/namedImportAudit.ts 做源码级对账。
 */

const ROOTS = [
  'src/pages/virtual-tryon',
  'src/components',
  'src/hooks',
  'src/lib',
  'src/context',
  'src/ui',
];

const baseInput: ValidationInput = {
  productCount: 1,
  referenceCount: 0,
  mode: 'smart',
  brief: '',
  modelDescription: '',
  count: 1,
  ratio: '3:4',
  resolution: '1k',
};

describe('万物上身页具名导入', () => {
  it('每条相对导入的名字都能在目标模块里找到', () => {
    const roots = ROOTS.map((root) => resolve(PROJECT_ROOT, root));

    expect(auditNamedImports(roots)).toEqual([]);
  });
});

describe('万物上身表单校验', () => {
  it('商品图必填且最多 6 张', () => {
    expect(validateVirtualTryon({ ...baseInput, productCount: 0 }).errors.product).toBe(
      '请至少上传 1 张商品图',
    );
    expect(validateVirtualTryon({ ...baseInput, productCount: 7 }).errors.product).toBe(
      '商品图最多 6 张',
    );
    expect(validateVirtualTryon({ ...baseInput, productCount: 6 }).ok).toBe(true);
  });

  it('只有参考模特模式要求 1 张参考图', () => {
    expect(validateVirtualTryon({ ...baseInput, mode: 'smart' }).ok).toBe(true);
    expect(validateVirtualTryon({ ...baseInput, mode: 'reference' }).errors.reference).toBe(
      '参考模特模式需要上传 1 张模特参考图',
    );
    expect(
      validateVirtualTryon({ ...baseInput, mode: 'reference', referenceCount: 1 }).ok,
    ).toBe(true);
  });

  it('张数越界与比例 / 分辨率缺失都会拦住提交', () => {
    const result = validateVirtualTryon({
      ...baseInput,
      count: 5,
      ratio: '',
      resolution: '',
    });

    expect(result.ok).toBe(false);
    expect(result.errors.count).toBe('生成张数需在 1–4 张之间');
    expect(result.errors.ratio).toBe('请选择生成比例');
    expect(result.errors.resolution).toBe('请选择分辨率');
  });

  it('张数收敛到 1–4，非法值回到下界', () => {
    expect(clampCount(0)).toBe(1);
    expect(clampCount(2.6)).toBe(3);
    expect(clampCount(99)).toBe(4);
    expect(clampCount(Number.NaN)).toBe(1);
  });
});

describe('万物上身价签与摘要', () => {
  it('能力缺失时明确写计费待接入，不显示 0 元', () => {
    expect(
      quoteLabelOf({
        capabilityLoading: false,
        capabilityMissing: true,
        capabilityBlocked: false,
        unitCost: null,
        modelQuote: null,
        count: 1,
      }),
    ).toBe('计费待后端接入');
    expect(
      quoteLabelOf({
        capabilityLoading: true,
        capabilityMissing: false,
        capabilityBlocked: false,
        unitCost: null,
        modelQuote: null,
        count: 1,
      }),
    ).toBeNull();
  });

  it('价签按张数折算，模型报价优先于基础价', () => {
    expect(
      quoteLabelOf({
        capabilityLoading: false,
        capabilityMissing: false,
        capabilityBlocked: false,
        unitCost: 5,
        modelQuote: null,
        count: 2,
      }),
    ).toBe('本次消耗 10 积分');
    expect(
      quoteLabelOf({
        capabilityLoading: false,
        capabilityMissing: false,
        capabilityBlocked: false,
        unitCost: 5,
        modelQuote: 7,
        count: 2,
      }),
    ).toBe('本次约 14 积分（按所选模型）');
  });

  it('摘要区分商品图与模特参考角色', () => {
    const smart = summaryOf(DEFAULT_FORM, 3, 0);
    const reference = summaryOf({ ...DEFAULT_FORM, mode: 'reference' }, 3, 1);

    expect(smart).toContainEqual({ label: '商品图', value: '3/6' });
    expect(smart).toContainEqual({ label: '模特参考', value: '无需上传' });
    expect(reference).toContainEqual({ label: '模特参考', value: '1/1' });
  });
});

