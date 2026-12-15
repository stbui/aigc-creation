import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { Button, SectionCard, TextAction, cn } from '../../ui';
import {
  STUDIO_BACK_LABEL,
  STUDIO_BACK_TO,
  STUDIO_MEMBER_UNIT_CREDITS,
  STUDIO_PENDING_NOTICE,
} from './constants';
import { StudioFieldView } from './fields';
import type { StudioSection, StudioValue, StudioValues } from './types';

export interface StudioHeaderProps {
  title: string;
  help?: string;
  onReset: () => void;
}

/** 页头：标题 + 说明 + 返回图片创作 + 新建任务。 */
export function StudioHeader({ title, help, onReset }: StudioHeaderProps) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="grid gap-1">
        <h1 className="m-0 text-xl leading-7 font-bold text-foreground">{title}</h1>
        {help ? (
          <p className="m-0 max-w-[560px] text-xs leading-5 text-[color:var(--text-desc)]">{help}</p>
        ) : null}
      </div>
      <div className="flex items-center gap-3">
        <Link
          to={STUDIO_BACK_TO}
          className="text-xs text-[var(--alp-text-7)] no-underline hover:text-brand"
        >
          ← {STUDIO_BACK_LABEL}
        </Link>
        <TextAction onClick={onReset}>新建任务</TextAction>
      </div>
    </header>
  );
}

export function StudioPendingNotice({ text = STUDIO_PENDING_NOTICE }: { text?: string }) {
  return (
    <p
      role="note"
      data-slot="studio-pending-notice"
      className="m-0 rounded-lg border border-dashed border-[var(--border-soft)] bg-[var(--surface-4)] px-3 py-2 text-xs leading-5 text-[color:var(--text-desc)]"
    >
      {text}
    </p>
  );
}

export interface StudioFormProps {
  sections: StudioSection[];
  values: StudioValues;
  onChange: (name: string, value: StudioValue) => void;
  addFiles: (name: string, files: File[], max: number) => string[];
  removeImage: (name: string, id: string) => void;
  /** 分区内追加的自定义内容（如组合预览），键为分区 id */
  extras?: Record<string, ReactNode>;
}

/** 单列表单主体：编号分区 → 字段，与 docs 里的 01/02/03 结构一致。 */
export function StudioForm({
  sections,
  values,
  onChange,
  addFiles,
  removeImage,
  extras,
}: StudioFormProps) {
  return (
    <div data-slot="studio-form" className="grid gap-3">
      {sections.map((section) => (
        <SectionCard
          key={section.id}
          title={
            <span className="flex items-baseline gap-2">
              {section.no ? (
                <span className="text-xs font-semibold text-[color:var(--text-desc)] tabular-nums">
                  {section.no}
                </span>
              ) : null}
              {section.label ? (
                <span className="text-[10px] tracking-wide text-[color:var(--text-desc)] uppercase">
                  {section.label}
                </span>
              ) : null}
              <span>
                {section.title}
                {section.required ? (
                  <i aria-hidden className="ml-[3px] not-italic font-bold text-danger-text">
                    *
                  </i>
                ) : null}
              </span>
            </span>
          }
        >
          {section.help ? (
            <p className="m-0 text-xs leading-5 text-[color:var(--text-desc)]">{section.help}</p>
          ) : null}
          {section.fields.map((field) => (
            <StudioFieldView
              key={field.name}
              field={field}
              value={values[field.name]}
              onChange={(value) => onChange(field.name, value)}
              addFiles={addFiles}
              removeImage={removeImage}
            />
          ))}
          {extras?.[section.id]}
        </SectionCard>
      ))}
    </div>
  );
}

export interface StudioSubmitBarProps {
  /** 表单未完成时的提示行 */
  hint?: string;
  count: string;
  unitCredits: number;
  disabled?: boolean;
  /** 主按钮文案前缀，默认「开始生成」 */
  label?: string;
  onSubmit: () => void;
}

/**
 * 底部生成区。
 *
 * 后端未接入：按钮在表单未完成时置灰，完成时保持可点击，点击只给出
 * 「后端待接入」的说明，不创建任务、不显示积分已扣。
 */
export function StudioSubmitBar({
  hint,
  count,
  unitCredits,
  disabled = false,
  label = '开始生成',
  onSubmit,
}: StudioSubmitBarProps) {
  const quantity = Number.parseInt(count, 10) || 0;
  const total = quantity * unitCredits;
  const memberTotal = quantity * STUDIO_MEMBER_UNIT_CREDITS;

  return (
    <div
      data-slot="studio-submit-bar"
      className="grid gap-3 rounded-xl bg-card px-4 pt-3.5 pb-4"
    >
      {hint ? (
        <p
          role="status"
          data-testid="studio-submit-hint"
          className="m-0 text-xs leading-[18px] text-[color:var(--text-desc)]"
        >
          {hint}
        </p>
      ) : null}
      <div className="flex items-center justify-between gap-3 text-xs text-[color:var(--text-desc)]">
        <span>单价 {unitCredits} 积分/张</span>
        <span data-testid="studio-member-badge" className="tabular-nums">
          {'会员 ✦ ' + memberTotal}
        </span>
      </div>
      <Button
        data-testid="studio-primary-button"
        className={cn(
          'h-10 w-full gap-2 rounded-[var(--radius-control)] border-0',
          'bg-[linear-gradient(90deg,var(--brand-light),var(--brand))] px-4 py-2',
          'text-[13px] font-extrabold text-card disabled:cursor-not-allowed disabled:opacity-55',
        )}
        disabled={disabled}
        onClick={onSubmit}
      >
        <strong className="text-sm leading-[22px] font-bold">
          {label} {quantity} 张
        </strong>
        <span
          data-testid="studio-credit-label"
          className="text-xs leading-normal font-medium whitespace-nowrap opacity-85 tabular-nums"
        >
          {total} 积分
        </span>
      </Button>
    </div>
  );
}
