import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { auditNamedImports, PROJECT_ROOT } from '../../../test/namedImportAudit';

/**
 * 003-009 一期页面的具名导入对账。
 *
 * 七张表单页共用 components/studio 一套控件；缺一个具名导出在 Vite 里只表现
 * 为 undefined，最终整页白屏，因此直接读源码核对相对导入。
 */
const ROOTS = [
  'src/components/studio',
  'src/pages/model-shoot',
  'src/pages/ai-outfit',
  'src/pages/model-image',
  'src/pages/outfit-fusion',
  'src/pages/ai-try-on',
  'src/pages/handheld-product',
  'src/pages/flat-lay-tryon',
  'src/components',
  'src/hooks',
  'src/lib',
  'src/context',
];

describe('创作表单页具名导入', () => {
  it('每条相对导入的名字都能在目标模块里找到', () => {
    const failures = auditNamedImports(ROOTS.map((root) => resolve(PROJECT_ROOT, root)));
    expect(failures).toEqual([]);
  });
});
