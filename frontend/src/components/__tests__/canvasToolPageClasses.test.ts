import { describe, expect, it } from 'vitest';

import {
  CANVAS_PAGE_BASE,
  CANVAS_PAGE_COLUMNS,
  CANVAS_PAGE_COLUMNS_COLLAPSED,
  CANVAS_PAGE_MOBILE,
  CANVAS_TOOL_DROPZONE,
  CANVAS_TOOL_DROPZONE_WITH_CARD,
  CANVAS_TOOL_DROPZONE_WITH_PLAIN,
} from '../canvasToolPageClasses';
import { MATTING_CHECKERBOARD } from '../mattingClasses';

/**
 * 画布系工具页共享骨架 / 上传区 / 棋盘格的单一事实源守卫。
 *
 * 这些字符串此前在局部重绘、去水印、一键抠图三页各写一份（有的逐字相同、
 * 有的仅 filled 态不同）。收成共享常量后，此测试钉住三条不变量：
 *   1. 页面根栅格的三栏 / 折叠 / 单列断点在共享处只此一份；
 *   2. 上传区三个变体共用同一底色 / 虚线边 / 单图缩略原子，差异只在 filled 态；
 *   3. 透明棋盘格只由 `--media-checker-mark` token 表达，不写裸 hex。
 */
describe('画布系工具页共享骨架', () => {
  it('根栅格是定高三栏，含 1200 / 1367 两个收窄断点', () => {
    expect(CANVAS_PAGE_BASE).toContain('max-h-[calc(100vh_-_var(--workspace-topbar-height))]');
    expect(CANVAS_PAGE_COLUMNS).toContain('grid-cols-[390px_minmax(520px,1fr)_176px]!');
    expect(CANVAS_PAGE_COLUMNS).toContain(
      'max-[1367px]:grid-cols-[minmax(340px,420px)_minmax(0,1fr)_192px]!',
    );
    expect(CANVAS_PAGE_COLUMNS).toContain(
      'max-[1201px]:grid-cols-[minmax(340px,420px)_minmax(0,1fr)]!',
    );
  });

  it('折叠态在宽屏释放第三列，1366 档左栏收成 216', () => {
    expect(CANVAS_PAGE_COLUMNS_COLLAPSED).toContain('grid-cols-[432px_minmax(560px,1fr)_192px]!');
    expect(CANVAS_PAGE_COLUMNS_COLLAPSED).toContain(
      'max-[1367px]:grid-cols-[216px_minmax(0,1fr)_192px]!',
    );
  });

  it('≤900 落成单列文档流', () => {
    expect(CANVAS_PAGE_MOBILE).toContain('max-[901px]:grid-cols-1!');
    expect(CANVAS_PAGE_MOBILE).toContain('max-[901px]:h-auto');
  });
});

describe('画布系上传区皮肤', () => {
  const CORE = 'bg-[var(--surface-5)]! border-[var(--tool-border-4)]! p-0! gap-2!';
  const SINGLE_THUMB =
    '[&_[data-slot=image-upload-thumbs][data-single]]:w-40! [&_[data-slot=image-upload-thumbs][data-single]]:max-w-full!';

  it('三个变体共用同一底色与单图缩略尺寸原子', () => {
    for (const variant of [
      CANVAS_TOOL_DROPZONE,
      CANVAS_TOOL_DROPZONE_WITH_CARD,
      CANVAS_TOOL_DROPZONE_WITH_PLAIN,
    ]) {
      expect(variant).toContain(CORE);
      expect(variant).toContain(SINGLE_THUMB);
    }
  });

  it('去水印变体只保留底色与提示，不接管有图态（自定义预览负责）', () => {
    expect(CANVAS_TOOL_DROPZONE).toContain('[&>[data-slot=image-upload-prompt]]:gap-2');
    expect(CANVAS_TOOL_DROPZONE).not.toContain('[&[data-filled]]');
  });

  it('局部重绘变体有图态收成 bg-card 定高框', () => {
    expect(CANVAS_TOOL_DROPZONE_WITH_CARD).toContain('[&[data-filled]]:h-40!');
    expect(CANVAS_TOOL_DROPZONE_WITH_CARD).toContain('[&[data-filled]]:bg-card!');
  });

  it('一键抠图变体有图态透明铺满，让棋盘格透出', () => {
    expect(CANVAS_TOOL_DROPZONE_WITH_PLAIN).toContain('[&[data-filled]]:bg-transparent!');
    expect(CANVAS_TOOL_DROPZONE_WITH_PLAIN).not.toContain('[&[data-filled]]:bg-card!');
  });
});

describe('透明棋盘格', () => {
  it('由 --media-checker-mark 四段渐变表达，24px 网格', () => {
    expect(MATTING_CHECKERBOARD).toContain('var(--media-checker-mark)');
    expect(MATTING_CHECKERBOARD).toContain('bg-[length:24px_24px]');
    expect(MATTING_CHECKERBOARD).toContain('bg-[var(--card-bg)]');
  });

  it('不写裸 hex 颜色', () => {
    expect(MATTING_CHECKERBOARD).not.toMatch(/#[0-9a-fA-F]{3,8}/);
  });
});
