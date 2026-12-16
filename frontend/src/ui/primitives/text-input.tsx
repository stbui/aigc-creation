import { useId, useState, type ComponentProps } from 'react';
import { LoaderCircle, Sparkles } from 'lucide-react';

import { Button } from '~/admin-ui/components/ui/button';
import { FieldDescription } from '~/admin-ui/components/ui/field';
import { Textarea } from '~/admin-ui/components/ui/textarea';
import { cn } from '../lib/cn';
import { VocabularyPicker, type TextInputVocabularyItem } from './vocabulary-picker';

export type { TextInputVocabularyItem } from './vocabulary-picker';

export interface TextInputVocabularyConfig {
  items: ReadonlyArray<TextInputVocabularyItem>;
  enabled?: boolean;
  label?: string;
  mode?: 'append' | 'replace';
  separator?: string;
}

export interface TextInputAiWriteConfig {
  onGenerate: () => string | Promise<string>;
  enabled?: boolean;
  disabled?: boolean;
  loading?: boolean;
  label?: string;
  onBeforeReplace?: () => Promise<boolean>;
  successMessage?: string;
}

export interface TextInputProps
  extends Omit<ComponentProps<typeof Textarea>, 'value' | 'onChange' | 'maxLength'> {
  value?: string;
  onValueChange: (value: string) => void;
  maxLength?: number;
  showCount?: boolean;
  aiWrite?: TextInputAiWriteConfig;
  vocabulary?: TextInputVocabularyConfig;
}

type Feedback = { tone: 'success' | 'error'; text: string };

export function TextInput({
  id,
  className,
  value = '',
  onValueChange,
  maxLength,
  showCount = false,
  aiWrite,
  vocabulary,
  'aria-describedby': ariaDescribedBy,
  ...props
}: TextInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const countId = `${inputId}-count`;
  const feedbackId = `${inputId}-feedback`;
  const isDisabled = props.disabled ?? false;
  const [internalLoading, setInternalLoading] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const loading = internalLoading || aiWrite?.loading === true;
  const aiEnabled = aiWrite?.enabled ?? true;
  const vocabularyEnabled = vocabulary?.enabled ?? true;
  const activeVocabulary =
    vocabularyEnabled && (vocabulary?.items.length ?? 0) > 0 ? vocabulary : undefined;
  const hasVocabulary = activeVocabulary !== undefined;
  const describedBy = [
    ariaDescribedBy,
    showCount ? countId : undefined,
    feedback ? feedbackId : undefined,
  ]
    .filter(Boolean)
    .join(' ');

  const generate = async () => {
    if (!aiWrite || !aiEnabled || aiWrite.disabled || loading) return;
    setFeedback(null);
    setInternalLoading(true);
    try {
      if (value.trim() && aiWrite.onBeforeReplace) {
        const confirmed = await aiWrite.onBeforeReplace();
        if (!confirmed) return;
      }

      const generated = (await aiWrite.onGenerate()).trim();
      if (!generated) {
        setFeedback({ tone: 'error', text: '这次没有生成可用内容，请重试。' });
        return;
      }
      if (maxLength !== undefined && generated.length > maxLength) {
        setFeedback({ tone: 'error', text: `生成内容超过 ${maxLength} 字，请调整后重试。` });
        return;
      }
      onValueChange(generated);
      setFeedback({
        tone: 'success',
        text: aiWrite.successMessage ?? '内容已写入，可继续编辑。',
      });
    } catch (error) {
      setFeedback({
        tone: 'error',
        text: error instanceof Error ? error.message : 'AI 帮写失败，请稍后重试。',
      });
    } finally {
      setInternalLoading(false);
    }
  };

  const selectVocabulary = (item: TextInputVocabularyItem) => {
    const next =
      vocabulary?.mode === 'replace'
        ? item.value
        : value.trim()
          ? `${value.trim()}${vocabulary?.separator ?? '、'}${item.value}`
          : item.value;
    if (maxLength !== undefined && next.length > maxLength) {
      setFeedback({ tone: 'error', text: `已达到 ${maxLength} 字上限，无法添加该词条。` });
      return;
    }
    setFeedback(null);
    onValueChange(next);
  };

  return (
    <div className="grid w-full gap-1">
      <div
        data-disabled={isDisabled || undefined}
        className="overflow-hidden rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--card-bg)] transition-[border-color,box-shadow] hover:border-[var(--border-hover)] focus-within:border-[var(--brand)] focus-within:shadow-[var(--ring-brand-soft)] data-[disabled]:cursor-not-allowed data-[disabled]:bg-[var(--surface-soft)] data-[disabled]:hover:border-[var(--border)]"
      >
        <Textarea
          id={inputId}
          value={value}
          maxLength={maxLength}
          disabled={isDisabled}
          aria-describedby={describedBy || undefined}
          aria-busy={loading || undefined}
          className={cn(
            'field-sizing-fixed min-h-24 resize-y rounded-none border-0 bg-transparent px-3 py-2.5 text-sm leading-6 shadow-none focus-visible:border-0 focus-visible:ring-0',
            className,
          )}
          onChange={(event) => {
            setFeedback(null);
            onValueChange(event.target.value);
          }}
          {...props}
        />
        {(aiWrite && aiEnabled) || hasVocabulary || showCount ? (
          <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-[var(--border-soft)] bg-[var(--surface-tint)] px-1.5 py-1">
            <div className="flex min-w-0 flex-wrap items-center gap-0.5">
              {aiWrite && aiEnabled ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 rounded-[var(--radius-tag)] px-2 text-xs"
                  disabled={isDisabled || loading || aiWrite.disabled}
                  aria-label={aiWrite.label ?? 'AI 帮写'}
                  onClick={() => void generate()}
                >
                  {loading ? (
                    <LoaderCircle data-icon="inline-start" className="animate-spin" />
                  ) : (
                    <Sparkles data-icon="inline-start" />
                  )}
                  {loading ? '生成中…' : aiWrite.label ?? 'AI 帮写'}
                </Button>
              ) : null}
              {activeVocabulary ? (
                <VocabularyPicker
                  items={activeVocabulary.items}
                  label={activeVocabulary.label}
                  disabled={isDisabled}
                  onSelect={selectVocabulary}
                />
              ) : null}
            </div>
            {showCount ? (
              <FieldDescription
                id={countId}
                aria-live="polite"
                className="ml-auto shrink-0 text-right text-xs tabular-nums text-[color:var(--text-muted)]"
              >
                {maxLength === undefined ? value.length : `${value.length}/${maxLength}`}
              </FieldDescription>
            ) : null}
          </div>
        ) : null}
      </div>
      {feedback ? (
        <p
          id={feedbackId}
          role="status"
          aria-live="polite"
          className={cn(
            'm-0 text-xs leading-5',
            feedback.tone === 'success'
              ? 'text-[color:var(--text-desc)]'
              : 'text-[color:var(--danger-text)]',
          )}
        >
          {feedback.text}
        </p>
      ) : null}
    </div>
  );
}
