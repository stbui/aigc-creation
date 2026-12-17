import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../context/AuthContext';
import { RealTryon } from '../RealTryon';
import { SCHEMA_TOOL_MAP } from '../tool-schema';

describe('真人图试衣', () => {
  it('重复选择示例可取消，新建任务保留模式和张数并清空图片', () => {
    const tool = SCHEMA_TOOL_MAP['real-tryon'];
    expect(tool.uploads.map((slot) => slot.max)).toEqual([6, 6]);
    render(
      <AuthProvider>
        <RealTryon tool={tool} />
      </AuthProvider>,
    );
    const sample = screen.getByTitle(tool.uploads[0].samples[0].url);
    fireEvent.click(sample);
    expect(sample).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(sample);
    expect(sample).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(sample);
    const mode = screen.getByRole('button', { name: /内衣/ });
    fireEvent.click(mode);
    fireEvent.change(screen.getByRole('combobox', { name: /生成张数/ }), {
      target: { value: '3' },
    });
    fireEvent.click(screen.getByRole('button', { name: /新建任务/ }));
    expect(mode).toHaveAttribute('aria-pressed', 'true');
    expect(sample).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: /开始生成 3 张.*9 点数/ })).toBeDisabled();
  });
});

it('从最近使用预览并选用模特后回填模特图', () => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  const item = { id: 'mg-01', catalog: 'ai_models', name: '沁语(青年)', src: '/model.webp' };
  localStorage.setItem('tryon:最近使用', JSON.stringify([item]));
  try {
    render(
      <AuthProvider>
        <RealTryon tool={SCHEMA_TOOL_MAP['real-tryon']} />
      </AuthProvider>,
    );
    fireEvent.click(screen.getByText(/从 AI 模特库挑选或本地上传模特图/));
    fireEvent.click(screen.getByRole('button', { name: /最近使用/ }));
    fireEvent.click(screen.getByAltText(item.name));
    fireEvent.click(screen.getByRole('button', { name: '选用此模特' }));
    expect(screen.queryByLabelText('选择模特')).toBeNull();
    expect(screen.getByAltText(item.name)).toHaveAttribute('src', item.src);
  } finally {
    vi.unstubAllGlobals();
    localStorage.removeItem('tryon:最近使用');
  }
});
