import type { ReactNode } from 'react';
import { Check } from 'lucide-react';

import { DEFAULT_CUSTOM_COLOR, type ColorOption } from '../lib/colorPalette';
import { cn, SectionCard, Slider } from '../ui';
import {
  TW_CARD_DENSE,
  TW_CARD_TITLE_GAP,
  TW_CUSTOM_INPUT,
  TW_CUSTOM_LABEL,
  TW_CUSTOM_PICKER,
  TW_CUSTOM_TRIGGER,
  TW_CUSTOM_TRIGGER_SELECTED,
  TW_PILL,
  TW_PILL_ACTIVE,
  TW_PILL_OPTIONS,
  TW_SWATCH,
  TW_SWATCH_CHECKER,
  TW_SWATCH_OPTIONS,
  TW_SWATCH_WHITE,
} from './toolWidgetsClasses';

/**
 * 修图系工具页共享控件 —— 数值均来自线上实拍 computed styles 实拍:
 *   背景颜色 (background-color-options): 7 项, 透明白底用棋盘格, 自定义带调色盘图标
 *   原图位置 (smart-expand-position-grid): 3x3 方向键九宫格
 *   滑杆 (rotate-angle-range): 标签 + 值 + shadcn Slider
 *   胶囊选项 (retouch-mode-options / 变体张数): 单选 pill, active 用品牌紫
 *
 * 色板取值不在这里定义 —— 见 `src/lib/colorPalette`。
 */

/** 背景/商品颜色选择 (线上实拍 background-color-option 实拍)。 */
export function ColorSwatchGrid({
  options,
  value,
  onChange,
  onCustom,
  customActive,
  customColor,
  ariaLabel,
}: {
  options: ColorOption[];
  value: string;
  onChange: (v: string) => void;
  onCustom?: () => void;
  customActive?: boolean;
  /** 自定义色块的当前颜色；未选中时该块仍显示线上实拍的彩虹图。 */
  customColor?: string;
  ariaLabel: string;
}) {
  return (
    <div className={TW_SWATCH_OPTIONS} aria-label={ariaLabel} data-testid="color-swatch-grid">
      {options.map((o) => {
        const active = o.value === value;
        const transparent = o.css === 'transparent';
        const white = o.css.toUpperCase() === '#FFFFFF';
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            aria-label={o.label}
            title={o.label}
            className={[
              TW_SWATCH,
              transparent ? TW_SWATCH_CHECKER : '',
              white ? TW_SWATCH_WHITE : '',
            ]
              .filter(Boolean)
              .join(' ')}
            style={transparent || white ? undefined : { background: o.css }}
            onClick={() => onChange(o.value)}
          >
            {active && <Check size={15} strokeWidth={3} aria-hidden />}
          </button>
        );
      })}
      {onCustom && (
        <div className={TW_CUSTOM_PICKER}>
          <button
            type="button"
            data-testid="color-custom-trigger"
            className={`${TW_CUSTOM_TRIGGER}${customActive ? ` ${TW_CUSTOM_TRIGGER_SELECTED}` : ''}`}
            style={customActive ? { background: customColor ?? DEFAULT_CUSTOM_COLOR } : undefined}
            aria-label="自定义颜色"
            title="自定义颜色"
            aria-pressed={customActive}
            onClick={onCustom}
          >
            <img src="/static/color.svg" alt="" aria-hidden />
            {customActive && (
              <Check size={15} strokeWidth={3} className="custom-check" aria-hidden />
            )}
          </button>
        </div>
      )}
    </div>
  );
}

/** 自定义 HEX 输入 (选中"自定义颜色"时展开) */
export function CustomColorInput({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <label className={TW_CUSTOM_LABEL}>
      <span>{label}</span>
      <input
        value={value}
        maxLength={7}
        placeholder="#RRGGBB"
        className={TW_CUSTOM_INPUT}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

const POSITION_CELLS: Array<{ value: string; glyph: string; label: string }> = [
  { value: 'top-left', glyph: '↖', label: '左上' },
  { value: 'top', glyph: '↑', label: '上' },
  { value: 'top-right', glyph: '↗', label: '右上' },
  { value: 'left', glyph: '←', label: '左' },
  { value: 'center', glyph: '⊙', label: '中' },
  { value: 'right', glyph: '→', label: '右' },
  { value: 'bottom-left', glyph: '↙', label: '左下' },
  { value: 'bottom', glyph: '↓', label: '下' },
  { value: 'bottom-right', glyph: '↘', label: '右下' },
];

/** 原图位置九宫格 (线上实拍 smart-expand-position-grid; center 默认) */
export function PositionGrid({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div
      className="grid w-24 grid-cols-[repeat(3,28px)] gap-1"
      role="radiogroup"
      aria-label="原图位置"
    >
      {POSITION_CELLS.map((c) => {
        const active = c.value === value;
        return (
          <button
            key={c.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`原图${c.label}`}
            title={`原图${c.label}`}
            className={`grid size-7 cursor-pointer place-items-center rounded-[3px] border p-0 text-sm leading-none ${
              active
                ? 'border-[var(--brand-hover)] bg-brand-bg text-[color:var(--brand-hover)]'
                : 'border-[var(--border-1)] bg-card text-[color:var(--tool-text-2)] hover:border-brand-light hover:text-brand'
            }`}
            onClick={() => onChange(c.value)}
          >
            {c.glyph}
          </button>
        );
      })}
    </div>
  );
}

/** 滑杆行 (线上实拍 rotate-angle-range; 值实时显示在标签里) */
export function RangeRow({
  label,
  display,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  display?: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div data-slot="range-row" className="grid gap-2 border-t border-[var(--tool-border-8)] pt-2.5">
      <span className="flex items-center justify-between text-xs leading-4 text-[color:var(--text-5)]">
        {label}
        <b data-slot="range-value" className="font-semibold text-brand tabular-nums">
          {display ?? value}
        </b>
      </span>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        thumbAriaLabel={label}
        onValueChange={([next]) => {
          if (typeof next === 'number') onChange(next);
        }}
      />
    </div>
  );
}

/** 胶囊单选 (线上实拍 retouch-mode-options / 变体张数按钮) */
export function PillOptions({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: Array<{ value: string; label: string }>;
  value: string;
  onChange: (v: string) => void;
  ariaLabel: string;
}) {
  return (
    <div className={TW_PILL_OPTIONS} role="radiogroup" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          className={o.value === value ? TW_PILL_ACTIVE : TW_PILL}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** 业务卡：外壳与标题行走 `SectionCard`，保留工具页的 `dense` / `titleGap` 变体 */
export function ToolCard({
  title,
  children,
  actions,
  className,
  dense = false,
  titleGap = false,
}: {
  title?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  /** 线上实拍页面级卡片 class（如 background-color-card / product-retouch-card） */
  className?: string;
  /** 紧凑内边距与间距（14px），用于颜色卡这类矮卡片 */
  dense?: boolean;
  /** 标题行下方留出 16px 间距，用于标题与内容需要拉开距离的卡片 */
  titleGap?: boolean;
}) {
  return (
    <SectionCard
      title={title}
      extra={title ? actions : undefined}
      titleAs="h2"
      className={cn(dense && TW_CARD_DENSE, className)}
      headerClassName={cn(
        'flex min-h-5 items-center justify-between gap-2.5',
        titleGap && TW_CARD_TITLE_GAP,
      )}
      titleClassName="font-bold leading-5 text-[color:var(--wb-text)]"
    >
      {children}
    </SectionCard>
  );
}

/** 开关 (线上实拍 image-translate-protect: role=switch, 默认开) */
export function ToolSwitch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex h-5 items-center justify-between gap-2.5">
      <span className="text-[13px] leading-[17.5px] text-[color:var(--wb-text)]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className={`flex h-5 w-9 cursor-pointer items-center rounded-full border-0 p-0 transition-colors ${
          checked ? 'justify-end bg-[color:var(--brand)]' : 'justify-start bg-border'
        }`}
        onClick={() => onChange(!checked)}
      >
        <i className="block size-[18px] rounded-full bg-card shadow-[var(--shadow-1)] transition-transform" />
      </button>
    </div>
  );
}
