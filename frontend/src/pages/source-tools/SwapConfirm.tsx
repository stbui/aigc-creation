import { useEffect, useState } from 'react';
import { useAuth, useLoginModalState } from '~/context/AuthContext';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '~/ui';
import { OUTPUT_KEYS, resolvePoints, schemaTotalImages } from './schema-logic';
import type { useSchemaToolState } from './schema-hooks';
import type { SchemaTool } from './schema-types';

export function SwapConfirm({
  tool,
  state,
  requested,
  close,
  execute,
}: {
  tool: SchemaTool;
  state: ReturnType<typeof useSchemaToolState>;
  requested: boolean;
  close: () => void;
  execute: () => void;
}) {
  const { token } = useAuth();
  const { loginOpen } = useLoginModalState();
  const [skip, setSkip] = useState(false);
  const [remember, setRemember] = useState(false);
  const count = schemaTotalImages(tool, state.values, state.images);
  const points = resolvePoints(tool, state.values, state.images);
  const ratio = String(state.values[OUTPUT_KEYS.ratio]);
  const description = tool.sections.flatMap(section => section.fields).find(field => field.kind === 'textarea');
  const prompt = description ? String(state.values[description.id] ?? '').trim() : '';
  useEffect(() => {
    if (!requested || loginOpen) return;
    if (!token || !state.canSubmit) close();
    else if (skip) execute();
  }, [requested, loginOpen, token, skip, state.canSubmit, close, execute]);
  return (
    <Dialog
      open={requested && !!token && !loginOpen && !skip && state.canSubmit}
      onOpenChange={(open) => {
        if (!open) {
          setRemember(false);
          close();
        }
      }}
    >
      <DialogContent className="swap-confirm">
        <DialogTitle>确认执行</DialogTitle>
        <DialogDescription>请确认本次任务信息，确认后将开始生成。</DialogDescription>
        <dl>
          {Object.entries({
            提示词: prompt || '（未填写文字描述）',
            类型: tool.title,
            模型: '智能生成',
            比例: ratio === '自动比例' ? '自动' : ratio,
            风格: '平衡',
            数量: count + ' 张',
          }).map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p>
          预计消耗 <strong>{points} 点数</strong>　共 {count} 张
        </p>
        <label>
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
          />{' '}
          不再提示，直接生成
        </label>
        <div>
          <button
            onClick={() => {
              setRemember(false);
              close();
            }}
          >
            取消
          </button>
          <button
            onClick={() => {
              setSkip(remember);
              execute();
            }}
          >
            确认执行
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
