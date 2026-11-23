import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { MultiFusionUploadCard } from '../MultiFusionUploadCard';

describe('MultiFusionUploadCard 主体图替换', () => {
  it('满位主体图提供可点击、可聚焦的替换入口', () => {
    const onUploadFiles = vi.fn();
    const { container } = render(
      <MultiFusionUploadCard
        subject={{ id: 'subject-1', url: '/subject.png', name: '主体图' }}
        accents={[]}
        uploading={false}
        totalCount={1}
        onUploadFiles={onUploadFiles}
        onRemoveSubject={vi.fn()}
        onRemoveAccent={vi.fn()}
        onOpenLibrary={vi.fn()}
        onOpenMobile={vi.fn()}
      />,
    );
    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('主体图文件框未渲染');
    const click = vi.spyOn(input, 'click').mockImplementation(() => {});
    const replace = screen.getByRole('button', { name: '替换主体图' });

    replace.focus();
    expect(document.activeElement).toBe(replace);
    fireEvent.click(replace);

    expect(click).toHaveBeenCalledTimes(1);
    expect(onUploadFiles).not.toHaveBeenCalled();
  });
});
