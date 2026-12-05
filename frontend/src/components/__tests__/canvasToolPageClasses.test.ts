import { describe, expect, it } from 'vitest';

import {
  CANVAS_TOOL_DROPZONE,
  CANVAS_TOOL_DROPZONE_WITH_CARD,
  CANVAS_TOOL_DROPZONE_WITH_PLAIN,
} from '../canvasToolPageClasses';
import { MATTING_CHECKERBOARD } from '../mattingClasses';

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
