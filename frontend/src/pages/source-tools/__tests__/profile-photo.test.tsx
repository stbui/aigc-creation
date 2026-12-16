import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../context/AuthContext';
import { TooltipProvider } from '../../../ui';
import { SourceToolPage } from '../page';
import {
  createProfilePhotoState,
  profileMissingSteps,
  profileTotalImages,
  profileTotalPoints,
} from '../profile-photo-logic';

describe('profile photo logic', () => {
  it('computes style count, total images and points from source rules', () => {
    const state = createProfilePhotoState();
    expect(profileTotalImages(state)).toBe(1);
    expect(profileTotalPoints(state)).toBe(3);
    expect(profileMissingSteps(state)).toEqual(['请先上传人像照', '请选择主题或上传参考图']);

    const withStyles = {
      ...state,
      styles: ['elite', 'ceo'],
      frames: ['head', 'half'],
      bgs: ['studio', 'office'],
      refs: [{ id: 'ref-1', name: 'ref.png', url: 'blob:ref' }],
      quantity: 2,
    };
    // 2 styles * 2 frames * 2 bgs + 1 ref * 2 frames = 10 base styles, * 2 = 20 images
    expect(profileTotalImages(withStyles)).toBe(20);
    expect(profileTotalPoints({ ...withStyles, modelKey: 'm2.5', resolution: '4K' })).toBe(120);
  });

  it('blocks more than 30 images per submission', () => {
    const state = {
      ...createProfilePhotoState(),
      portrait: [{ id: 'p', name: 'p.png', url: 'blob:p' }],
      styles: ['elite', 'ceo', 'lawyer'],
      frames: ['head', 'half', 'full'],
      bgs: ['studio', 'office'],
      quantity: 2,
    };
    // 3 * 3 * 2 = 18 base, * 2 = 36
    expect(profileMissingSteps(state)).toEqual([
      '单次最多生成 30 张，请减少形象风格、构图 / 背景选项或每种样式生成张数',
    ]);
  });
});

function renderProfilePhoto() {
  return render(
    <AuthProvider>
      <TooltipProvider>
        <MemoryRouter initialEntries={['/source-tools/profile-photo']}>
          <Routes><Route path="/source-tools/:slug" element={<SourceToolPage />} /></Routes>
        </MemoryRouter>
      </TooltipProvider>
    </AuthProvider>,
  );
}

describe('profile photo page interactions', () => {
  it('shows source-style guide, disabled submit and missing-step tooltip', () => {
    renderProfilePhoto();

    expect(screen.getByText('AI 职业形象照 · 多套形象一次生成')).toBeInTheDocument();
    expect(screen.getByText('上传一张生活照，多选职场形象，一键出商务形象照')).toBeInTheDocument();
    expect(screen.getByText('还需完成 2 步')).toBeInTheDocument();
    expect(screen.getByText('请先上传人像照')).toBeInTheDocument();
    expect(screen.getByText('请选择主题或上传参考图')).toBeInTheDocument();
    expect(screen.getByTestId('tool-primary-button')).toBeDisabled();
    expect(screen.getByText('约消耗 3 积分')).toBeInTheDocument();
  });

  it('fills portrait from samples, selects styles from the library and updates totals', () => {
    renderProfilePhoto();

    fireEvent.click(screen.getByRole('button', { name: '示例 1' }));
    expect(screen.getByRole('button', { name: '移除 示例 1' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /选择多个形象风格/ }));
    const library = screen.getByTestId('profile-style-library');
    expect(within(library).getByText('形象风格库')).toBeInTheDocument();
    expect(within(library).getByText('已选 0')).toBeInTheDocument();

    fireEvent.click(within(library).getByRole('button', { name: '商务精英' }));
    fireEvent.click(within(library).getByRole('button', { name: '总裁气场' }));
    expect(within(library).getByText('已选 2')).toBeInTheDocument();
    expect(within(library).getByRole('button', { name: '完成（2）' })).toBeInTheDocument();

    fireEvent.click(within(library).getByRole('button', { name: '男士' }));
    expect(within(library).queryByRole('button', { name: '总裁气场' })).not.toBeInTheDocument();
    fireEvent.click(within(library).getByRole('button', { name: '正装商务' }));
    expect(within(library).getByRole('button', { name: '商务精英' })).toBeInTheDocument();
    expect(within(library).queryByRole('button', { name: '领英头像' })).not.toBeInTheDocument();

    fireEvent.click(within(library).getByRole('button', { name: '完成（2）' }));
    expect(screen.queryByTestId('profile-style-library')).not.toBeInTheDocument();

    expect(screen.getByText('= 2 种样式 × 每种 1 张 = 共 2 张')).toBeInTheDocument();
    expect(screen.getByText('✦ 开始生成 2 张')).toBeInTheDocument();
    expect(screen.getByText('约消耗 6 积分')).toBeInTheDocument();
    expect(screen.getByTestId('tool-primary-button')).toBeEnabled();
  });

  it('toggles composition and background, ratio, quantity, model and resolution', () => {
    renderProfilePhoto();

    fireEvent.click(screen.getByRole('button', { name: '示例 1' }));
    fireEvent.click(screen.getByRole('button', { name: /选择多个形象风格/ }));
    fireEvent.click(screen.getByRole('button', { name: '商务精英' }));
    fireEvent.click(screen.getByRole('button', { name: '完成（1）' }));

    fireEvent.click(screen.getByRole('button', { name: '头肩特写' }));
    fireEvent.click(screen.getByRole('button', { name: '虚化办公室' }));
    expect(screen.getByText('= 4 种样式 × 每种 1 张 = 共 4 张')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: '16:9' }));
    expect(screen.getByRole('radio', { name: '16:9' })).toHaveAttribute('aria-checked', 'true');

    fireEvent.click(screen.getByRole('combobox', { name: '每种样式生成张数' }));
    fireEvent.click(screen.getByRole('option', { name: '3' }));
    expect(screen.getByText('= 4 种样式 × 每种 3 张 = 共 12 张')).toBeInTheDocument();
    expect(screen.getByText('约消耗 36 积分')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('combobox', { name: '出图模型' }));
    fireEvent.click(screen.getByRole('option', { name: /模型2.5/ }));
    expect(screen.getByText('4 积分/张')).toBeInTheDocument();
    expect(screen.getByText('约消耗 48 积分')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('combobox', { name: '分辨率' }));
    fireEvent.click(screen.getByRole('option', { name: '4K' }));
    expect(screen.getByText('6 积分/张')).toBeInTheDocument();
    expect(screen.getByText('约消耗 72 积分')).toBeInTheDocument();
  });

  it('edits the brief in place and in the zoom dialog, then resets via new task', () => {
    renderProfilePhoto();

    const brief = screen.getByRole('textbox', { name: '补充要求' });
    fireEvent.change(brief, { target: { value: '深蓝西装' } });
    expect(screen.getByText('4/500')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /放大编辑/ }));
    const zoom = screen.getByRole('textbox', { name: '补充要求（放大编辑）' });
    expect(zoom).toHaveValue('深蓝西装');
    fireEvent.change(zoom, { target: { value: '深蓝西装，不戴眼镜' } });
    expect(screen.getByText('9/500')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '清空' }));
    expect(zoom).toHaveValue('');
    fireEvent.click(screen.getByRole('button', { name: '完成' }));
    expect(screen.queryByRole('textbox', { name: '补充要求（放大编辑）' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '示例 2' }));
    fireEvent.click(screen.getByRole('button', { name: '+ 新建任务' }));
    expect(screen.queryByRole('button', { name: '移除 示例 2' })).not.toBeInTheDocument();
    expect(screen.getByTestId('tool-primary-button')).toBeDisabled();
    expect(screen.getByText('约消耗 3 积分')).toBeInTheDocument();
  });

  it('shows validation errors when the portrait upload has an unsupported file', () => {
    renderProfilePhoto();
    const input = screen.getByLabelText('上传人像照');
    const file = new File(['gif'], 'bad.gif', { type: 'image/gif' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(screen.getByRole('alert')).toHaveTextContent('请选择 10MB 以内的 JPG、PNG 或 WebP 图片');
    expect(screen.getByTestId('tool-primary-button')).toBeDisabled();
  });


  it('hides and restores recommended samples', () => {
    renderProfilePhoto();
    expect(screen.getByRole('button', { name: '示例 1' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '隐藏推荐示例' }));
    expect(screen.queryByRole('button', { name: '示例 1' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '显示推荐示例' }));
    expect(screen.getByRole('button', { name: '示例 1' })).toBeInTheDocument();
  });

  it('clears selected styles in the library and closes it with the close button', () => {
    renderProfilePhoto();
    fireEvent.click(screen.getByRole('button', { name: /选择多个形象风格/ }));
    const library = screen.getByTestId('profile-style-library');
    fireEvent.click(within(library).getByRole('button', { name: '商务精英' }));
    expect(within(library).getByText('已选 1')).toBeInTheDocument();
    fireEvent.click(within(library).getByRole('button', { name: '清空已选' }));
    expect(within(library).getByText('已选 0')).toBeInTheDocument();
    expect(within(library).getByRole('button', { name: '清空已选' })).toBeDisabled();
    fireEvent.click(within(library).getByRole('button', { name: '关闭' }));
    expect(screen.queryByTestId('profile-style-library')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /选择多个形象风格/ })).toBeInTheDocument();
  });

  it('warns when a single submission exceeds 30 images', () => {
    renderProfilePhoto();
    fireEvent.click(screen.getByRole('button', { name: '示例 1' }));
    fireEvent.click(screen.getByRole('button', { name: /选择多个形象风格/ }));
    const library = screen.getByTestId('profile-style-library');
    for (const name of ['商务精英', '墨黑西装', '雾蓝西装', '岩灰西装']) {
      fireEvent.click(within(library).getByRole('button', { name }));
    }
    fireEvent.click(within(library).getByRole('button', { name: '完成（4）' }));
    for (const name of ['头肩特写', '全身']) fireEvent.click(screen.getByRole('button', { name }));
    for (const name of ['虚化办公室', '书架书房']) fireEvent.click(screen.getByRole('button', { name }));
    // 4 styles * 3 frames * 3 bgs = 36 > 30
    expect(screen.getByTestId('tool-primary-button')).toBeDisabled();
    expect(screen.getByText('单次最多生成 30 张，请减少形象风格、构图 / 背景选项或每种样式生成张数')).toBeInTheDocument();
  });

  it('uploads portrait locally and clears the missing portrait step', () => {
    const createObjectURL = vi.fn(() => 'blob:portrait');
    const originalCreate = URL.createObjectURL;
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    try {
      renderProfilePhoto();
      const input = screen.getByLabelText('上传人像照');
      const file = new File(['image'], 'portrait.png', { type: 'image/png' });
      fireEvent.change(input, { target: { files: [file] } });
      expect(screen.getByRole('button', { name: '移除 portrait.png' })).toBeInTheDocument();
      expect(screen.queryByText('请先上传人像照')).not.toBeInTheDocument();
      expect(screen.getByText('请选择主题或上传参考图')).toBeInTheDocument();
    } finally {
      if (originalCreate) Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: originalCreate });
      else delete (URL as unknown as { createObjectURL?: unknown }).createObjectURL;
    }
  });

  it('closes the style library with Escape and moves ratio selection with arrow keys', () => {
    renderProfilePhoto();
    fireEvent.click(screen.getByRole('button', { name: /选择多个形象风格/ }));
    expect(screen.getByTestId('profile-style-library')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('profile-style-library')).not.toBeInTheDocument();

    const current = screen.getByRole('radio', { name: '3:4' });
    expect(current).toHaveAttribute('aria-checked', 'true');
    fireEvent.keyDown(current, { key: 'ArrowRight' });
    expect(screen.getByRole('radio', { name: '4:3' })).toHaveAttribute('aria-checked', 'true');
  });

  it('uploads reference images locally and shows background hint', () => {
    const createObjectURL = vi.fn(() => 'blob:ref');
    const revokeObjectURL = vi.fn();
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });

    try {
      renderProfilePhoto();
      const input = screen.getByLabelText('上传风格参考图');
      const file = new File(['image'], 'style.png', { type: 'image/png' });
      fireEvent.change(input, { target: { files: [file] } });

      expect(createObjectURL).toHaveBeenCalled();
      expect(screen.getByText('风格参考图自带场景，不叠加背景选项。')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: '移除 style.png' })).toBeInTheDocument();
    } finally {
      if (originalCreate) Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: originalCreate });
      else delete (URL as unknown as { createObjectURL?: unknown }).createObjectURL;
      if (originalRevoke) Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: originalRevoke });
      else delete (URL as unknown as { revokeObjectURL?: unknown }).revokeObjectURL;
    }
  });
});
