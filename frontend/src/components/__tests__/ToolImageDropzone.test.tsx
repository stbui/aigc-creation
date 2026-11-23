import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ToolImageDropzone } from '../ToolImageDropzone';

function renderFilledSingle(onFiles = vi.fn()) {
  const inputRef = createRef<HTMLInputElement>();
  const result = render(
    <ToolImageDropzone
      title="上传参考图"
      images={[{ id: 'asset-1', url: '/asset.png', name: '参考图片' }]}
      max={1}
      uploading={false}
      fileInputRef={inputRef}
      onFiles={onFiles}
      onRemove={vi.fn()}
      onOpenLibrary={vi.fn()}
      onOpenMobile={vi.fn()}
      noun="参考图片"
      single
    />,
  );
  const input = result.container.querySelector<HTMLInputElement>('input[type="file"]');
  const dropzone = result.container.querySelector<HTMLElement>('.pk-dropzone');
  if (!input || !dropzone) throw new Error('单图上传区未渲染完整');
  return { ...result, input, dropzone, onFiles };
}

describe('ToolImageDropzone 单图满位替换', () => {
  it('点击满位上传区会重新打开文件选择框', () => {
    const { input, dropzone } = renderFilledSingle();
    const click = vi.spyOn(input, 'click').mockImplementation(() => {});

    fireEvent.click(dropzone);

    expect(click).toHaveBeenCalledTimes(1);
  });

  it('替换按钮可聚焦、可用键盘触发且不会让上传区重复打开文件框', async () => {
    const user = userEvent.setup();
    const { input } = renderFilledSingle();
    const click = vi.spyOn(input, 'click').mockImplementation(() => {});
    const replace = screen.getByRole('button', { name: '替换参考图片' });

    replace.focus();
    expect(document.activeElement).toBe(replace);
    await user.keyboard('{Enter}');

    expect(click).toHaveBeenCalledTimes(1);
  });

  it('替换按钮可点击，满位后拖拽仍会回传文件', () => {
    const onFiles = vi.fn();
    const { input, dropzone } = renderFilledSingle(onFiles);
    const click = vi.spyOn(input, 'click').mockImplementation(() => {});

    fireEvent.click(screen.getByRole('button', { name: '替换参考图片' }));
    expect(click).toHaveBeenCalledTimes(1);

    const file = new File(['image'], 'next.png', { type: 'image/png' });
    fireEvent.drop(dropzone, { dataTransfer: { files: [file] } });
    expect(onFiles).toHaveBeenCalledTimes(1);
    expect(onFiles.mock.calls[0][0][0]).toBe(file);
  });
});
