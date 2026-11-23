import { fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ToolImageDropzone } from '../ToolImageDropzone';

/**
 * T-033 回归：单图满位后的「重新选择」（T-025）。
 *
 * 契约（爆款复刻参考图 / 多图融合主体图这类 max=1 的位子）：
 *   - 点击已选图命中区能重新开框；
 *   - 拖拽替换不回退（落下文件仍然交给 onFiles）；
 *   - 键盘也能重新选择（焦点可达 + Enter 开框）。
 */

const IMAGE = { id: 'asset-1', url: '/uploads/probe.png', name: 'probe.png' };

function renderFilledSingle(onFiles = vi.fn()) {
  const result = render(
    <ToolImageDropzone
      title="上传参考图（爆款图）"
      images={[IMAGE]}
      max={1}
      uploading={false}
      onFiles={onFiles}
      onRemove={vi.fn()}
      onOpenLibrary={vi.fn()}
      onOpenMobile={vi.fn()}
      noun="参考图片"
      single
    />,
  );
  const area = result.container.querySelector<HTMLElement>('[data-slot="image-upload-area"]');
  if (!area) throw new Error('找不到上传命中区');
  return { ...result, area };
}

describe('单图满位重新选择（T-033）', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('点击已选图命中区重新打开文件选择', () => {
    const inputClick = vi.spyOn(HTMLInputElement.prototype, 'click');
    const { area } = renderFilledSingle();

    fireEvent.click(area);

    expect(inputClick).toHaveBeenCalled();
  });

  it('拖拽替换不回退：满位时落下文件仍回传 onFiles', () => {
    const onFiles = vi.fn();
    const { area } = renderFilledSingle(onFiles);
    const file = new File(['x'], 'next.png', { type: 'image/png' });

    const drop = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(drop, 'dataTransfer', { value: { files: [file] } });
    area.dispatchEvent(drop);

    expect(drop.defaultPrevented).toBe(true);
    expect(onFiles).toHaveBeenCalledTimes(1);
    expect(onFiles.mock.calls[0][0][0]).toBe(file);
  });

  it('键盘可重新选择：满位命中区内有「替换…」按钮，可聚焦且点击开框', () => {
    const inputClick = vi.spyOn(HTMLInputElement.prototype, 'click');
    const { area } = renderFilledSingle();

    const replaceButton = Array.from(area.querySelectorAll<HTMLButtonElement>('button')).find(
      (node) => /替换|重新选择|重新上传/.test(node.getAttribute('aria-label') ?? node.textContent ?? ''),
    );

    expect(
      replaceButton,
      '单图满位后没有「替换」按钮：命中区是 div（role=group、无 tabindex），' +
        '键盘用户无法重新选择图片',
    ).toBeTruthy();

    // 真 <button> 才能被 Tab 聚焦、被 Enter / Space 原生触发
    expect(replaceButton?.tagName).toBe('BUTTON');
    expect(replaceButton?.disabled).toBe(false);

    replaceButton?.focus();
    expect(document.activeElement).toBe(replaceButton);

    fireEvent.click(replaceButton as HTMLButtonElement);
    expect(inputClick).toHaveBeenCalled();
  });
});