import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../../../context/AuthContext';
import { SourceToolPage } from '../page';

describe('source tool page layout', () => {
  function renderTool() {
    return render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/source-tools/ai-edit']}>
          <Routes><Route path="/source-tools/:slug" element={<SourceToolPage />} /></Routes>
        </MemoryRouter>
      </AuthProvider>,
    );
  }

  it('renders the tool configuration and right-side guide/result tabs', () => {
    renderTool();

    expect(screen.queryByText('MODEL / STUDIO')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '返回工作台' })).not.toBeInTheDocument();
    expect(screen.queryByText('上传素材')).not.toBeInTheDocument();
    expect(screen.queryByText('调整配置')).not.toBeInTheDocument();
    expect(screen.queryByText('检查预览')).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /功能示例/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /创作结果/ })).toBeInTheDocument();
  });

  it('disables generation until the required local upload is provided', () => {
    renderTool();

    const submit = screen.getByTestId('tool-primary-button');
    expect(submit).toBeDisabled();

    const file = new File(['image'], 'source.png', { type: 'image/png' });
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input).not.toBeNull();
    fireEvent.change(input as HTMLInputElement, { target: { files: [file] } });

    expect(submit).toBeEnabled();
  });
});
