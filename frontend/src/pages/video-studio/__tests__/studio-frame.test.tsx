import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { StudioFrame } from '../StudioFrame';

function mount(signedIn = false) {
  const onLogin = vi.fn();
  render(
    <StudioFrame signedIn={signedIn} onLogin={onLogin} onMembership={vi.fn()}>
      <textarea aria-label="草稿" defaultValue="分镜一" />
    </StudioFrame>,
  );
  return onLogin;
}

describe('视频工作台导航', () => {
  it('工作区直接展示创作内容', () => {
    mount();
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(screen.getByDisplayValue('分镜一')).toBeTruthy();
  });

  it('访客可以打开登录并关闭悬浮提示', () => {
    const login = mount();
    fireEvent.click(screen.getByText('即刻登录'));
    expect(login).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByLabelText('关闭登录提示'));
    expect(screen.queryByText('即刻登录')).toBeNull();
  });

  it('登录后显示账户入口', () => {
    mount(true);
    expect(screen.getByRole('button', { name: '账户' })).toBeTruthy();
    expect(screen.queryByText('即刻登录')).toBeNull();
  });
});
