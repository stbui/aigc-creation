import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { promptToolsApi } from '../lib/api';
import { promptToolErrorMessage } from '../lib/promptToolMessages';
import type { PromptToolResult } from '../types/api';
import {
  useApp,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Spinner,
} from '../ui';
import {
  PT_BTN,
  PT_BTN_DISABLED,
  PT_BTN_GHOST,
  PT_BTN_PRIMARY,
  PT_MODAL_EYEBROW,
  PT_MODAL_HEAD,
  PT_MODAL_TITLE,
  PT_POLISH_ACTIONS,
  PT_POLISH_COUNT,
  PT_POLISH_FOOT,
  PT_POLISH_LOADING,
  PT_POLISH_OUTPUT,
  PT_POLISH_SOURCE,
  PT_POLISH_SOURCE_BODY,
  PT_POLISH_SOURCE_HEAD,
  PT_POLISH_SOURCE_LABEL,
  PT_POLISH_SOURCE_NOTE,
  PT_POLISH_TEXTAREA,
  PT_POLISH_TEXTONLY,
  PT_POLISH_TEXTONLY_ON,
} from './promptPolishClasses';

/**
 * AI 润色弹窗
 *
 * ## 线上实拍实拍结构 (2026-10-20 浏览器实测 + 截图)
 *
 *   ┌────────────────────────────────────────┐
 *   │ 创意生图                            [×] │  ← 眉标 + 右上关闭
 *   │ AI润色                                  │  ← 标题 18px/700
 *   ├────────────────────────────────────────┤
 *   │ ┌────────────────────────────────────┐ │
 *   │ │ 原始提示词          仅润色文字     │ │  ← 只读原文区, 右上为开关
 *   │ │ 把这款产品放在未来感厨房场景中…   │ │
 *   │ └────────────────────────────────────┘ │
 *   │ ┌────────────────────────────────────┐ │
 *   │ │ 点击下方"开始润色"后, AI 将在这里  │ │  ← 输出区 (可编辑)
 *   │ │ 生成优化后的提示词                 │ │
 *   │ │                                    │ │
 *   │ └────────────────────────────────────┘ │
 *   │ 0 字              [开始润色]  [应用]    │  ← 字数 / 提交 / 应用
 *   └────────────────────────────────────────┘
 *
 * ## 行为
 *
 *   - 打开时把当前提示词填入「原始提示词」区 (只读, 供对照)
 *   - 「开始润色」→ 调后端 → 文本写入输出区, 「应用」按钮转为可用
 *   - 「应用」→ 把输出区文本回填到主表单提示词框, 关闭弹窗
 *   - 「仅润色文字」→ 只改措辞不增删要素 (对应后端 textOnly)
 *
 * ## 诚实披露
 *
 * 输出区下方标注产出来源，不向前台暴露内部名称。
 */

export interface PromptPolishModalProps {
  open: boolean;
  /** 当前主表单里的提示词 (作为润色输入) */
  value: string;
  /** 应用时的回填回调 */
  onApply: (text: string) => void;
  onCancel: () => void;
}

export function PromptPolishModal({ open, value, onApply, onCancel }: PromptPolishModalProps) {
  const { message } = useApp();
  const [output, setOutput] = useState('');
  const [textOnly, setTextOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PromptToolResult | null>(null);
  /** 每次打开都重置: 上一次的润色结果不该留在新弹窗里 */
  const openedRef = useRef(false);

  useEffect(() => {
    if (open && !openedRef.current) {
      openedRef.current = true;
      setOutput('');
      setTextOnly(false);
      setResult(null);
    }
    if (!open) openedRef.current = false;
  }, [open]);

  const run = async () => {
    if (!value.trim()) {
      message.warning('请先在提示词框中输入内容');
      return;
    }
    setLoading(true);
    try {
      const r = await promptToolsApi.polish(value.trim(), textOnly);
      setOutput(r.text);
      setResult(r);
      if (!r.text) message.warning('这次没有生成可用内容，请重试');
    } catch (e) {
      message.error(promptToolErrorMessage(e, 'polish'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className="pt-polish-modal gap-4 p-6 sm:max-w-[600px]">
        <DialogTitle className="sr-only">AI润色</DialogTitle>
        <DialogDescription className="sr-only">使用 AI 润色当前提示词。</DialogDescription>
        <div className={PT_MODAL_HEAD}>
          <span className={PT_MODAL_EYEBROW}>创意生图</span>
          <h2 className={PT_MODAL_TITLE}>AI润色</h2>
        </div>
        {/* 原始提示词 (只读, 供对照) */}
        <div className={PT_POLISH_SOURCE}>
          <div className={PT_POLISH_SOURCE_HEAD}>
            <span className={PT_POLISH_SOURCE_LABEL}>原始提示词</span>
            <button
              type="button"
              className={`${PT_POLISH_TEXTONLY}${textOnly ? ` ${PT_POLISH_TEXTONLY_ON}` : ''}`}
              onClick={() => setTextOnly((v) => !v)}
              title="仅润色文字：不增删画面要素"
            >
              仅润色文字
            </button>
          </div>
          <div className={PT_POLISH_SOURCE_BODY}>{value || '（提示词为空）'}</div>
        </div>

        {/* 输出区 */}
        <div className={PT_POLISH_OUTPUT}>
          <textarea
            className={PT_POLISH_TEXTAREA}
            value={output}
            placeholder={'点击下方"开始润色"后, AI 将在这里生成优化后的提示词'}
            onChange={(e) => setOutput(e.target.value)}
          />
          {loading && (
            <div className={PT_POLISH_LOADING}>
              <Spinner className="size-4" />
            </div>
          )}
        </div>

        {/* 底部: 字数 + 操作 */}
        <div className={PT_POLISH_FOOT}>
          <span className={PT_POLISH_COUNT}>{output.length} 字</span>
          <div className={PT_POLISH_ACTIONS}>
            <button type="button" className={`${PT_BTN} ${PT_BTN_GHOST} ${loading ? PT_BTN_DISABLED : ''}`} onClick={() => void run()} disabled={loading}>
              <RefreshCw size={13} />
              开始润色
            </button>
            <button
              type="button"
              className={`${PT_BTN} ${PT_BTN_PRIMARY} ${!output.trim() ? PT_BTN_DISABLED : ''}`}
              disabled={!output.trim()}
              onClick={() => onApply(output.trim())}
            >
              应用
            </button>
          </div>
        </div>

        {result && <p className={PT_POLISH_SOURCE_NOTE}>内容由智能助手生成</p>}
      </DialogContent>
    </Dialog>
  );
}
