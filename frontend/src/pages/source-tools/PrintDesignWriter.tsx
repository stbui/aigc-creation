import { useLayoutEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useAuth } from '~/context/AuthContext';
import { promptToolsApi } from '~/lib/api';
import { promptToolErrorMessage } from '~/lib/promptToolMessages';
import type { SchemaValues } from './schema-types';

export function PrintDesignWriter({ values, maxLength, onChange }: {
  values: SchemaValues;
  maxLength: number;
  onChange: (value: string) => void;
}) {
  const { token, openLogin } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const version = useRef(0);
  const brief = [
    '原创印花设计稿，干净背景，独立图案，描述题材、氛围、构图和颜色。',
    values['printdesign-f0'], values['printdesign-f1'], values['printdesign-f2'],
    values['printdesign-f3'], values['printdesign-f4'], values['printdesign-f5'],
  ].filter(Boolean).join('，');

  // 编辑描述、切换题材或新建任务后，丢弃旧请求的结果。
  useLayoutEffect(() => {
    setBusy(false);
    setError('');
    return () => { version.current += 1; };
  }, [brief, token]);

  async function write() {
    if (!token) return openLogin();
    if (busy) return;
    const request = ++version.current;
    setBusy(true);
    setError('');
    try {
      const { text } = await promptToolsApi.polish(brief);
      if (request !== version.current) return;
      if (!text.trim()) throw new Error();
      onChange(text.trim().slice(0, maxLength));
    } catch (cause) {
      if (request === version.current) setError(promptToolErrorMessage(cause, 'polish'));
    } finally {
      if (request === version.current) setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="schema-text-action schema-text-action--ai" disabled={busy}
        title="一键帮写补充说明" onClick={write}>
        <Sparkles aria-hidden="true" />{busy ? 'AI 帮写中…' : 'AI 帮写'}
      </button>
      {error && <span className="schema-error" role="alert">{error}</span>}
    </>
  );
}
