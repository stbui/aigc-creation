import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../context/AuthContext';
import { TooltipProvider } from '../../../ui';
import { SourceToolPage } from '../page';
import {
  aiEditMissingSteps,
  aiEditPointsPerImage,
  aiEditTotalImages,
  aiEditTotalPoints,
  createAiEditState,
} from '../ai-edit-logic';

function renderAiEdit() {
  return render(
    <AuthProvider>
      <TooltipProvider>
        <MemoryRouter initialEntries={['/source-tools/ai-edit']}>
          <Routes><Route path="/source-tools/:slug" element={<SourceToolPage />} /></Routes>
        </MemoryRouter>
      </TooltipProvider>
    </AuthProvider>,
  );
}

describe('ai-edit logic', () => {
  it('starts with the image step only and default 3 points', () => {
    const state = createAiEditState();
    expect(aiEditMissingSteps(state)).toEqual(['请先上传图片']);
    expect(aiEditTotalImages(state)).toBe(1);
    expect(aiEditPointsPerImage(state.modelKey, state.resolution)).toBe(3);
    expect(aiEditTotalPoints(state)).toBe(3);
  });

  it('computes points from model and resolution', () => {
    expect(aiEditPointsPerImage('m2', '1K')).toBe(3);
    expect(aiEditPointsPerImage('m2', '4K')).toBe(5);
    expect(aiEditPointsPerImage('m2.5', '4K')).toBe(6);
    const state = { ...createAiEditState(), quantity: 3, modelKey: 'm2.5' as const, resolution: '4K' as const };
    expect(aiEditTotalImages(state)).toBe(3);
    expect(aiEditTotalPoints(state)).toBe(18);
  });

  it('clears all steps once an image is present (brief is optional)', () => {
    const state = {
      ...createAiEditState(),
      images: [{ id: 'i', name: 'a.png', url: 'blob:a' }],
      brief: '换成简洁的浅色背景',
    };
    expect(aiEditMissingSteps(state)).toEqual([]);
  });
});

describe('ai-edit page interactions', () => {
  it('shows source-style guide, disabled submit and no step guide', () => {
    renderAiEdit();
    expect(screen.getByText('AI 万能改图 · 一句话精准改图')).toBeInTheDocument();
    expect(screen.getByText('上传图片，一句话描述修改需求，AI 一键精准改图')).toBeInTheDocument();
    expect(screen.queryByText('请先上传图片')).not.toBeInTheDocument();
    expect(screen.queryByText('请先填写改图指令')).not.toBeInTheDocument();
    expect(screen.queryByText(/还需完成 \d 步/)).not.toBeInTheDocument();
    expect(screen.getByTestId('tool-primary-button')).toBeDisabled();
    expect(screen.getByText('约消耗 3 积分')).toBeInTheDocument();
  });

  it('fills an image from recommended samples and unlocks AI write', () => {
    renderAiEdit();
    fireEvent.click(screen.getByRole('button', { name: '推荐示例 1' }));
    expect(screen.getByRole('button', { name: '移除 推荐示例 1' })).toBeInTheDocument();
    expect(screen.queryByText('请先上传图片')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'AI 帮写' })).toBeEnabled();
  });

  it('applies a quick play to the brief and updates the count', () => {
    renderAiEdit();
    fireEvent.click(screen.getByRole('button', { name: '换背景' }));
    const brief = screen.getByRole('textbox', { name: '修改指令' }) as HTMLTextAreaElement;
    expect(brief.value).toContain('背景');
    expect(screen.queryByText('请先填写改图指令')).not.toBeInTheDocument();
  });

  it('shows source-style case dialog with four examples and inserts on use', () => {
    renderAiEdit();
    fireEvent.click(screen.getByRole('button', { name: '指令案例' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/使用建议：每次编辑使用单指令会更好/)).toBeInTheDocument();
    for (const cmd of ['把包包改为蓝色', '把图片风格变为漫画风', '把图片变清晰', '把背景改为海滩']) {
      expect(screen.getByText(`指令：${cmd}`)).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole('button', { name: '用此指令' }));
    const brief = screen.getByRole('textbox', { name: '修改指令' }) as HTMLTextAreaElement;
    expect(brief.value).toBe('把包包改为蓝色');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('edits the brief in the zoom dialog and clears it', () => {
    renderAiEdit();
    fireEvent.click(screen.getByRole('button', { name: /放大编辑/ }));
    const zoom = screen.getByRole('textbox', { name: '修改指令（放大编辑）' });
    fireEvent.change(zoom, { target: { value: '去掉画面中的杂物' } });
    expect(screen.getByText('8/500')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '清空' }));
    expect(zoom).toHaveValue('');
    fireEvent.click(screen.getByRole('button', { name: '完成' }));
    expect(screen.queryByRole('textbox', { name: '修改指令（放大编辑）' })).not.toBeInTheDocument();
  });

  it('selects ratio, quantity, model and resolution with recalculated points', () => {
    renderAiEdit();
    fireEvent.click(screen.getByRole('button', { name: '推荐示例 1' }));
    fireEvent.click(screen.getByRole('button', { name: '换背景' }));

    fireEvent.click(screen.getByRole('radio', { name: '16:9' }));
    expect(screen.getByRole('radio', { name: '16:9' })).toHaveAttribute('aria-checked', 'true');

    fireEvent.click(screen.getByRole('combobox', { name: '生成张数' }));
    fireEvent.click(screen.getByRole('option', { name: '3' }));
    expect(screen.getByText('约消耗 9 积分')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('combobox', { name: '出图模型' }));
    fireEvent.click(screen.getByRole('option', { name: /模型2.5/ }));
    fireEvent.click(screen.getByRole('combobox', { name: '分辨率' }));
    fireEvent.click(screen.getByRole('option', { name: '4K' }));
    expect(screen.getByText('6 积分/张')).toBeInTheDocument();
    expect(screen.getByText('约消耗 18 积分')).toBeInTheDocument();
    expect(screen.getByTestId('tool-primary-button')).toBeEnabled();
  });

  it('hides and restores recommended samples', () => {
    renderAiEdit();
    expect(screen.getByRole('button', { name: '推荐示例 1' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '隐藏推荐示例' }));
    expect(screen.queryByRole('button', { name: '推荐示例 1' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '显示推荐示例' }));
    expect(screen.getByRole('button', { name: '推荐示例 1' })).toBeInTheDocument();
  });

  it('resets all fields via new task', () => {
    renderAiEdit();
    fireEvent.click(screen.getByRole('button', { name: '推荐示例 1' }));
    fireEvent.click(screen.getByRole('button', { name: '换背景' }));
    fireEvent.click(screen.getByRole('button', { name: '+ 新建任务' }));
    expect(screen.queryByRole('button', { name: '移除 推荐示例 1' })).not.toBeInTheDocument();
    expect(screen.getByTestId('tool-primary-button')).toBeDisabled();
    expect(screen.getByText('约消耗 3 积分')).toBeInTheDocument();
  });

  it('rejects unsupported upload files', () => {
    renderAiEdit();
    const input = screen.getByLabelText('上传图片');
    fireEvent.change(input, { target: { files: [new File(['gif'], 'bad.gif', { type: 'image/gif' })] } });
    expect(screen.getByRole('alert')).toHaveTextContent('请选择 10MB 以内的 JPG、PNG 或 WebP 图片');
    expect(screen.getByTestId('tool-primary-button')).toBeDisabled();
  });

  it('uploads local images and clears the image step', () => {
    const createObjectURL = vi.fn(() => 'blob:ai-edit');
    const original = URL.createObjectURL;
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    try {
      renderAiEdit();
      const input = screen.getByLabelText('上传图片');
      fireEvent.change(input, { target: { files: [new File(['image'], '商品.png', { type: 'image/png' })] } });
      expect(screen.getByRole('button', { name: '移除 商品.png' })).toBeInTheDocument();
      expect(screen.queryByText('请先上传图片')).not.toBeInTheDocument();
    } finally {
      if (original) Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: original });
      else delete (URL as unknown as { createObjectURL?: unknown }).createObjectURL;
    }
  });
});
