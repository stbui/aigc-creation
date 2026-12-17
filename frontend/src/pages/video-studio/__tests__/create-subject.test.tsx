import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CreateSubjectDialog } from '../CreateSubjectDialog';

const session = vi.hoisted(() => ({ token: '', openLogin: vi.fn() }));

vi.mock('../hooks', () => ({
  useAuth: () => session,
  useLoginModalState: () => ({ loginOpen: false }),
  useImageUpload: () => ({
    images: session.token ? [{ url: '/uploads/portrait.webp' }] : [],
    uploading: false,
    library: { open: false },
  }),
}));

describe('创建我的角色主体', () => {
  it('游客保存时触发登录', () => {
    session.token = '';
    const onSave = vi.fn();
    render(<CreateSubjectDialog onSave={onSave} onClose={vi.fn()} />);
    fireEvent.click(screen.getByText('保存主体'));
    expect(session.openLogin).toHaveBeenCalledOnce();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('使用选中的正面图和填写的外观描述创建主体', () => {
    session.token = 'signed-in';
    const onSave = vi.fn();
    render(<CreateSubjectDialog onSave={onSave} onClose={vi.fn()} />);
    fireEvent.click(screen.getByText('保存主体'));
    expect(screen.getByRole('alert').textContent).toBe('请输入主体名称');
    fireEvent.change(screen.getByLabelText('主体名称'), { target: { value: ' 骑士 ' } });
    fireEvent.change(screen.getByLabelText(/外观特征描述/), { target: { value: '银色短发' } });
    fireEvent.click(screen.getByText('保存主体'));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      type: '我的主体', name: '骑士', desc: '银色短发', cover: '/uploads/portrait.webp',
    }));
  });
});
