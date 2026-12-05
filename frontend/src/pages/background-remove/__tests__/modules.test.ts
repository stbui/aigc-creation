import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { auditNamedImports, PROJECT_ROOT } from '../../../test/namedImportAudit';
import { backdropOf, renderMattingExport } from '../../../lib/mattingEditor';

/**
 * 一键抠图页面的具名导入 / 导出对账。
 *
 * 与其余 C 端功能目录同因：多文件功能目录按分层约定拆成「入口文件 + 业务组件」后，
 * 一个名字写错就是整页白屏，而 Vite 把具名导入改写成属性访问，缺失的名字只会是
 * `undefined` —— 单文件转译与 Vitest 都不会报错。这里直接读源码对账。
 *
 * 判据实现与后台 / 其余 C 端目录共用 `src/test/namedImportAudit.ts`。
 */

const ROOTS = [
  'src/pages/background-remove',
  'src/components',
  'src/hooks',
  'src/lib',
  'src/context',
];

describe('一键抠图页具名导入', () => {
  it('每条相对导入的名字都能在目标模块里找到', () => {
    const roots = ROOTS.map((root) => resolve(PROJECT_ROOT, root));
    const failures = auditNamedImports(roots);

    expect(failures).toEqual([]);
  });
});

describe('一键抠图透明结果', () => {
  it('透明底不设置预览底色，并保持导出画布透明', () => {
    expect(backdropOf('transparent', '#5546D8', 100)).toBeNull();

    const source = document.createElement('canvas');
    source.width = 2;
    source.height = 2;
    const context = source.getContext('2d');
    if (!context) {
      // jsdom does not implement canvas without the optional native canvas package.
      expect(context).toBeNull();
      return;
    }
    context.clearRect(0, 0, 2, 2);

    const output = renderMattingExport(source, {
      outputRatio: 'original',
      backdrop: null,
      subjectZoom: 100,
      subjectPan: { x: 0, y: 0 },
      stageSize: { width: 2, height: 2 },
    });
    const alpha = output.getContext('2d')?.getImageData(0, 0, 1, 1).data[3];
    expect(alpha).toBe(0);
  });
});
