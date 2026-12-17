import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../context/AuthContext';
import { TooltipProvider } from '../../../ui';
import { SourceToolPage } from '../page';
import { ID_PHOTO_POINTS_PER_IMAGE } from '../id-photo-config';
import {
  createIdPhotoState,
  idPhotoMissingSteps,
  idPhotoSizeOf,
  idPhotoTotalPoints,
} from '../id-photo-logic';

describe('id photo logic', () => {
  it('starts with 一寸 / 白底 / 1 套 and computes points from quantity', () => {
    const state = createIdPhotoState();
    expect(state.size).toBe('1inch');
    expect(state.bg).toBe('white');
    expect(state.quantity).toBe(1);
    expect(idPhotoSizeOf('1inch').px).toBe('295x413');
    expect(idPhotoSizeOf('visaUS').px).toBe('600x600');
    expect(idPhotoTotalPoints(state)).toBe(ID_PHOTO_POINTS_PER_IMAGE);
    expect(idPhotoTotalPoints({ ...state, quantity: 4 })).toBe(12);
    expect(idPhotoMissingSteps(state)).toEqual(['请先上传人像照']);
  });

  it('clears missing steps once a portrait exists', () => {
    const state = {
      ...createIdPhotoState(),
      portrait: [{ id: 'p', name: 'p.png', url: 'blob:p' }],
    };
    expect(idPhotoMissingSteps(state)).toEqual([]);
  });
});

function renderIdPhoto() {
  return render(
    <AuthProvider>
      <TooltipProvider>
        <MemoryRouter initialEntries={['/source-tools/id-photo']}>
          <Routes><Route path="/source-tools/:slug" element={<SourceToolPage />} /></Routes>
        </MemoryRouter>
      </TooltipProvider>
    </AuthProvider>,
  );
}

describe('id photo page interactions', () => {
  it('shows form sections, disabled submit and missing portrait hint', () => {
    renderIdPhoto();

    expect(screen.getByRole('heading', { name: '证件照制作' })).toBeInTheDocument();
    expect(screen.getByText('多规格 · 多底色 · 保持人物五官不变')).toBeInTheDocument();
    expect(screen.getByText('0/1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '+ 新建任务' })).toBeInTheDocument();
    expect(screen.getByText('推荐示例')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '示例 1' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { name: /证件照规格/ }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('heading', { name: /底色/ }).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /^一寸/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '白底' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('按选中规格输出冲印级尺寸（295x413 像素）。')).toBeInTheDocument();
    expect(screen.queryByText('请先上传人像照')).not.toBeInTheDocument();
    expect(screen.getByText('约消耗 3 积分')).toBeInTheDocument();
    expect(screen.getByTestId('tool-primary-button')).toBeDisabled();
    expect(screen.getByText('✦ 开始生成 1 张')).toBeInTheDocument();
    expect(screen.getByText('3 积分')).toBeInTheDocument();
  });

  it('switches spec with dynamic pixel tip and selects a background', () => {
    renderIdPhoto();

    fireEvent.click(screen.getByRole('button', { name: /^二寸/ }));
    expect(screen.getByRole('button', { name: /^二寸/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /^一寸/ })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('按选中规格输出冲印级尺寸（413x579 像素）。')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^美签/ }));
    expect(screen.getByText('按选中规格输出冲印级尺寸（600x600 像素）。')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '蓝底' }));
    expect(screen.getByRole('button', { name: '蓝底' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '白底' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('updates quantity, total images and points together', () => {
    renderIdPhoto();

    fireEvent.click(screen.getByRole('combobox', { name: '生成套数' }));
    fireEvent.click(screen.getByRole('option', { name: '3' }));

    expect(screen.getByText('✦ 开始生成 3 张')).toBeInTheDocument();
    expect(screen.getByText('约消耗 9 积分')).toBeInTheDocument();
    expect(screen.getByText('9 积分')).toBeInTheDocument();
  });

  it('selects a sample, validates on generate and resets via new task', () => {
    renderIdPhoto();

    fireEvent.click(screen.getByRole('button', { name: '示例 2' }));
    expect(screen.getByRole('button', { name: '移除 示例 2' })).toBeInTheDocument();
    expect(screen.queryByText('请先上传人像照')).not.toBeInTheDocument();
    expect(screen.getByTestId('tool-primary-button')).toBeEnabled();

    fireEvent.click(screen.getByTestId('tool-primary-button'));
    expect(screen.getByText('配置已检查，可以继续调整参数。')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^二寸/ }));
    fireEvent.click(screen.getByRole('button', { name: '红底' }));
    fireEvent.change(screen.getByRole('textbox', { name: '补充要求' }), { target: { value: '深色西装' } });
    fireEvent.click(screen.getByRole('combobox', { name: '生成套数' }));
    fireEvent.click(screen.getByRole('option', { name: '2' }));

    fireEvent.click(screen.getByRole('button', { name: '+ 新建任务' }));
    expect(screen.queryByRole('button', { name: '移除 示例 2' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^一寸/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '白底' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('textbox', { name: '补充要求' })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: '生成套数' })).toHaveTextContent('1');
    expect(screen.getByTestId('tool-primary-button')).toBeDisabled();
    expect(screen.getByText('约消耗 3 积分')).toBeInTheDocument();
  });

  it('edits the brief in place and in the zoom dialog', () => {
    renderIdPhoto();

    const brief = screen.getByRole('textbox', { name: '补充要求' });
    expect(brief).toHaveAttribute('placeholder', '如：正装、免冠、露耳、领带颜色等（选填）');
    fireEvent.change(brief, { target: { value: '深色西装' } });
    expect(screen.getByText('4/500')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /放大编辑/ }));
    const zoom = screen.getByRole('textbox', { name: '补充要求（放大编辑）' });
    expect(zoom).toHaveValue('深色西装');
    fireEvent.change(zoom, { target: { value: '深色西装，不戴眼镜' } });
    expect(screen.getByText('9/500')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '清空' }));
    expect(zoom).toHaveValue('');
    fireEvent.click(screen.getByRole('button', { name: '完成' }));
    expect(screen.queryByRole('textbox', { name: '补充要求（放大编辑）' })).not.toBeInTheDocument();
  });

  it('rejects unsupported portrait files with an alert', () => {
    renderIdPhoto();
    const input = screen.getByLabelText('上传人像照');
    const file = new File(['gif'], 'bad.gif', { type: 'image/gif' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(screen.getByRole('alert')).toHaveTextContent('请选择 10MB 以内的 JPG、PNG 或 WebP 图片');
    expect(screen.getByTestId('tool-primary-button')).toBeDisabled();
  });

  it('uploads a local portrait, enables submit and revokes the preview url', () => {
    const createObjectURL = vi.fn(() => 'blob:portrait');
    const revokeObjectURL = vi.fn();
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });
    try {
      renderIdPhoto();
      const input = screen.getByLabelText('上传人像照');
      const file = new File(['image'], 'portrait.png', { type: 'image/png' });
      fireEvent.change(input, { target: { files: [file] } });
      expect(screen.getByRole('button', { name: '移除 portrait.png' })).toBeInTheDocument();
      expect(screen.queryByText('请先上传人像照')).not.toBeInTheDocument();
      expect(screen.getByTestId('tool-primary-button')).toBeEnabled();

      fireEvent.click(screen.getByRole('button', { name: '移除 portrait.png' }));
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:portrait');
      expect(screen.getByTestId('tool-primary-button')).toBeDisabled();
    } finally {
      if (originalCreate) Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: originalCreate });
      else delete (URL as unknown as { createObjectURL?: unknown }).createObjectURL;
      if (originalRevoke) Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: originalRevoke });
      else delete (URL as unknown as { revokeObjectURL?: unknown }).revokeObjectURL;
    }
  });

  it('hides and restores recommended samples', () => {
    renderIdPhoto();
    expect(screen.getByRole('button', { name: '示例 1' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '隐藏推荐示例' }));
    expect(screen.queryByRole('button', { name: '示例 1' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '显示推荐示例' }));
    expect(screen.getByRole('button', { name: '示例 1' })).toBeInTheDocument();
  });

  it('renders the guide pane and switches to the empty result tab', () => {
    renderIdPhoto();
    expect(screen.getByText('证件照制作 · 多规格多底色')).toBeInTheDocument();
    expect(screen.getByText('上传人像，一键生成多规格、多底色的合规证件照')).toBeInTheDocument();
    expect(screen.getByText('规格效果预览')).toBeInTheDocument();
    expect(screen.getByText('白底 / 蓝底 / 红底 / 灰底')).toBeInTheDocument();
    expect(screen.getByText('同一人像按不同规格裁切，尺寸与比例一目了然')).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: /证件照示例/ })).toHaveLength(6);
    expect(screen.getByText('295x413 px')).toBeInTheDocument();
    expect(screen.getByText('600x600 px')).toBeInTheDocument();
    expect(screen.getByText('2×')).toBeInTheDocument();
    expect(screen.getByText('3×')).toBeInTheDocument();
    expect(screen.getByText('六种常用规格')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /创作结果/ }));
    expect(screen.getByText('效果图预览')).toBeInTheDocument();
    expect(screen.getByText('证件照制作尚未生成内容。完成左侧配置后，可在此查看结果。')).toBeInTheDocument();
  });
});
