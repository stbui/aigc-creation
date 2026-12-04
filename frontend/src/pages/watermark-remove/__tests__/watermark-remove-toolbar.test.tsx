import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { WatermarkRemoveToolbar } from '../WatermarkRemoveToolbar';
import { SHORTCUT_HINT as WATERMARK_HINT } from '../constants';

/**
 * 去水印画布工具条的可读名称与快捷键提示守卫。
 *
 * 历史回归：
 *   - 工具栏 `aria-label` 曾从局部重绘整段抄成「重绘工具」，读屏用户听到的是别的工具名；
 *   - 底部提示 `SHORTCUT_HINT` 曾跨页从 `../local-redraw/constants` 导入，
 *     于是去水印页显示出「B 涂抹 · E 擦除」—— 本页只有抓手 / 框选，根本没有这两个工具。
 */
describe('去水印工具栏无障碍名称', () => {
  it('工具栏名称是「水印标注工具」而不是照抄的「重绘工具」', () => {
    render(<WatermarkRemoveToolbar tool="rect" onToolChange={vi.fn()} />);
    const toolbar = screen.getByRole('toolbar');
    expect(toolbar).toHaveAttribute('aria-label', '水印标注工具');
    expect(toolbar).not.toHaveAttribute('aria-label', '重绘工具');
  });
});

describe('去水印快捷键提示', () => {
  it('只声明本页真实存在的工具（抓手 / 框选），不含 B 涂抹 / E 擦除', () => {
    expect(WATERMARK_HINT).toContain('H 抓手');
    expect(WATERMARK_HINT).not.toContain('涂抹');
    expect(WATERMARK_HINT).not.toContain('擦除');
  });
});
