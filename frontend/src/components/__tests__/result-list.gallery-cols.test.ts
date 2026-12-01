import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * 结果画廊列数（T-023 回归）—— 2026-11-30 CSS→Tailwind 迁移后的源码断言。
 *
 * 组件按 `FC_GALLERY_COLS[cols]` 显式输出 `grid-cols-[repeat(N,minmax(0,1fr))]`，
 * 窄屏「一刀切 2 列 / 1 列」由 `FC_GALLERY_NARROW` 的任意媒体变体 + `!` 后缀压过：
 *   - 媒体变体必须是闭区间 `[@media(max-width:640px)]:`，不能用 `max-[640px]:`
 *     （Tailwind 产出 `not all and (width>=640px)` = width<640px，640 整点失效，
 *     与真实页面实测口径「640 整点起 2 列、641 起仍 6 列」冲突）；
 *   - 覆盖必须带 `!`（Tailwind 无两段类 + 源码顺序机制，`!` 是唯一保赢手段）；
 *   - ≤480 档必须写在 ≤640 档之后（同宽度闭区间，后者更窄必须后置生效）。
 * jsdom 不跑媒体查询层叠，这里用源码断言守同一条不变量。
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE = readFileSync(join(HERE, '..', 'resultListClasses.ts'), 'utf8');

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '');
}

describe('result-list 画廊窄屏列数（T-023）', () => {
  const css = stripComments(SOURCE);

  it('窄屏 2 列用闭区间媒体变体声明一次（640 整点生效）', () => {
    const matches = css.match(/\[@media\(max-width:640px\)\]:grid-cols-2!/g) ?? [];
    expect(matches).toHaveLength(1);
    // 禁用开区间写法：640 整点必须仍在覆盖范围内
    expect(css).not.toContain('max-[640px]:grid-cols-2');
    expect(css).not.toContain('width<640px');
  });

  it('极窄 ≤480 用闭区间只声明一次 1 列', () => {
    const matches = css.match(/\[@media\(max-width:480px\)\]:grid-cols-1!/g) ?? [];
    expect(matches).toHaveLength(1);
    expect(css).not.toContain('max-[480px]:grid-cols-1');
  });

  it('覆盖带 ! 后缀，压过任何列数选择；640 档排在 480 档之前', () => {
    const p640 = css.indexOf('[@media(max-width:640px)]:grid-cols-2!');
    const p480 = css.indexOf('[@media(max-width:480px)]:grid-cols-1!');
    expect(p640).toBeGreaterThan(0);
    expect(p480).toBeGreaterThan(p640);
    // 同一常量内（FC_GALLERY_NARROW），条目都带 !
    const narrowBlock = css.slice(
      css.indexOf('export const FC_GALLERY_NARROW'),
      css.indexOf('export const', css.indexOf('export const FC_GALLERY_NARROW') + 1),
    );
    expect(narrowBlock).toContain('!');
  });

  it('用户列数选择仍由 FC_GALLERY_COLS 显式表达（3~6）', () => {
    for (const n of [3, 4, 5, 6]) {
      expect(css).toContain(`grid-cols-[repeat(${n},minmax(0,1fr))]`);
    }
  });
});
