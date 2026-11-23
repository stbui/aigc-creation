import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ImageUploadArea } from '../image-upload-area';

/**
 * T-033 回归：禁用态拖拽与上传朗读（T-032）。
 *
 * 契约：
 *   1. `disabled` 时不处理文件，但必须 `preventDefault` —— 否则浏览器会按默认
 *      行为打开被拖入的图片、导航离开当前页面（用户填好的参数全靠 SPA 状态才不丢）。
 *   2. 上传中要有一处可读文本进 `aria-live`，且只播报一次。
 */

const IMAGE = { id: 'asset-1', url: '/uploads/probe.png', name: 'probe.png' };

function makeFile(name = 'a.png') {
  return new File(['x'], name, { type: 'image/png' });
}

function getArea(container: HTMLElement) {
  const area = container.querySelector<HTMLElement>('[data-slot="image-upload-area"]');
  if (!area) throw new Error('找不到上传命中区');
  return area;
}

function dispatchDrag(target: HTMLElement, type: 'dragover' | 'drop', files: File[] = []) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', { value: { files } });
  target.dispatchEvent(event);
  return event;
}

describe('禁用态拖拽（T-033）', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('disabled 时 dragover / drop 仍阻止默认行为，且不接收文件', () => {
    const onFiles = vi.fn();
    const inputClick = vi.spyOn(HTMLInputElement.prototype, 'click');
    const { container } = render(
      <ImageUploadArea images={[]} max={1} ariaLabel="上传区" disabled onFiles={onFiles} />,
    );
    const area = getArea(container);

    const over = dispatchDrag(area, 'dragover');
    const drop = dispatchDrag(area, 'drop', [makeFile()]);

    expect(over.defaultPrevented).toBe(true);
    expect(drop.defaultPrevented).toBe(true);
    expect(onFiles).not.toHaveBeenCalled();
    expect(inputClick).not.toHaveBeenCalled();
  });

  it('上传中（uploading + disabled）拖入图片同样不导航、不接收', () => {
    const onFiles = vi.fn();
    const { container } = render(
      <ImageUploadArea
        images={[IMAGE]}
        max={1}
        ariaLabel="上传区"
        uploading
        disabled
        onFiles={onFiles}
      />,
    );
    const area = getArea(container);

    const drop = dispatchDrag(area, 'drop', [makeFile()]);

    expect(drop.defaultPrevented).toBe(true);
    expect(onFiles).not.toHaveBeenCalled();
  });

  it('非禁用时落下的文件仍会回传（回归保护）', () => {
    const onFiles = vi.fn();
    const { container } = render(
      <ImageUploadArea images={[]} max={3} ariaLabel="上传区" onFiles={onFiles} />,
    );
    const area = getArea(container);

    const drop = dispatchDrag(area, 'drop', [makeFile()]);

    expect(drop.defaultPrevented).toBe(true);
    expect(onFiles).toHaveBeenCalledTimes(1);
  });
});

describe('上传中朗读（T-033）', () => {
  it('上传中渲染唯一的可读状态文本，并挂在 aria-live 上', () => {
    const { container } = render(
      <ImageUploadArea images={[]} max={1} ariaLabel="上传区" uploading onFiles={vi.fn()} />,
    );

    const loading = container.querySelector('[data-slot="image-upload-loading"]');
    expect(loading).not.toBeNull();
    expect(loading?.getAttribute('aria-live')).toBe('polite');

    // 文本存在且只出现一次（重复播报的常见来源是同一句挂在多个 live 区）
    const liveTexts = Array.from(container.querySelectorAll('[aria-live]')).map((node) =>
      (node.textContent ?? '').trim(),
    );
    expect(liveTexts.filter((text) => text.includes('上传中'))).toHaveLength(1);
    expect(screen.getAllByText(/上传中/)).toHaveLength(1);
  });

  it('上传结束后朗读节点消失（不会残留旧状态）', () => {
    const { container, rerender } = render(
      <ImageUploadArea images={[]} max={1} ariaLabel="上传区" uploading onFiles={vi.fn()} />,
    );
    expect(container.querySelector('[data-slot="image-upload-loading"]')).not.toBeNull();

    rerender(<ImageUploadArea images={[IMAGE]} max={1} ariaLabel="上传区" onFiles={vi.fn()} />);

    expect(container.querySelector('[data-slot="image-upload-loading"]')).toBeNull();
    expect(screen.queryAllByText(/上传中/)).toHaveLength(0);
  });
});