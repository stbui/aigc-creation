import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { auditNamedImports, PROJECT_ROOT } from '../../../test/namedImportAudit';
import { DEFAULT_FORM } from '../constants';
import { summaryOf, validateVirtualTryon, type ValidationInput } from '../utils';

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

});

describe('万物上身配置摘要', () => {
  it('摘要区分商品图与模特参考角色且不包含生成格式', () => {
    const smart = summaryOf(DEFAULT_FORM, 3, 0);
    const reference = summaryOf({ ...DEFAULT_FORM, mode: 'reference' }, 3, 1);

    expect(smart).toContainEqual({ label: '商品图', value: '3/6' });
    expect(smart).toContainEqual({ label: '模特参考', value: '无需上传' });
    expect(reference).toContainEqual({ label: '模特参考', value: '1/1' });
    expect(smart.find((item) => item.label === '生成格式')).toBeUndefined();
  });
});

