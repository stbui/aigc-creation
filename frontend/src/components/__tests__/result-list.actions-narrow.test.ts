import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * 结果操作区（每行张数 + 刷新）窄屏排布（T-046 回归）—— 2026-11-30
 * CSS→Tailwind 迁移后的源码断言。
 *
 * ≤640 时外壳工具栏已竖排（tool-workspace 的 .pk-result-toolbar），
 * 操作区独占一行：列数选择靠左、刷新靠右。基础规则默认右对齐
 * （justify-end），窄屏覆盖 width:100% + space-between；Tailwind 下
 * 覆盖用闭区间媒体变体 + `!` 后缀保证赢过基础档。
 *
 * 真实页面实测见 Transfers/T046-shots/（measure.json + 9 档截图）。
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE = readFileSync(join(HERE, '..', 'resultListClasses.ts'), 'utf8');

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '');
}

describe('result-list 操作区窄屏排布（T-046）', () => {
  const css = stripComments(SOURCE);
  /** 常量名与其值可能分行书写（数组 join），截取从声明到下一个 export 的整块 */
  const actionsBlock = css.slice(
    css.indexOf('export const FC_RESULT_ACTIONS'),
    css.indexOf('export const', css.indexOf('export const FC_RESULT_ACTIONS') + 1),
  );

  it('基础规则默认右对齐（覆盖压掉的就是这一条）', () => {
    expect(actionsBlock).toBeDefined();
    expect(actionsBlock).toContain('justify-end');
  });

  it('窄屏覆盖声明 width 100% 与 space-between，用闭区间媒体变体 + !', () => {
    expect(actionsBlock).toMatch(/\[@media\(max-width:640px\)\]:w-full!/);
    expect(actionsBlock).toMatch(/\[@media\(max-width:640px\)\]:justify-between!/);
    // 基础档同样带 ! —— 同一工具类两档并存时只有 ! 能保证覆盖生效
    expect(actionsBlock).toContain('w-full!');
    expect(actionsBlock).toContain('justify-between!');
    // 禁用开区间写法：640 整点必须仍在覆盖范围内
    expect(actionsBlock).not.toContain('max-[640px]:w-full');
    expect(actionsBlock).not.toContain('max-[640px]:justify-between');
  });

  it('覆盖写在基础档同一常量内（不再依赖源码顺序的媒体块）', () => {
    // 迁移后基础与覆盖在同一条类串里，覆盖随元素类名一次性生效
    expect(actionsBlock).toContain('flex flex-wrap items-center justify-end');
    expect(actionsBlock).toContain('[@media(max-width:640px)]:justify-between!');
  });
});
