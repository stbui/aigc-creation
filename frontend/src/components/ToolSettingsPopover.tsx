import { ChevronDown, X } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { ratioOptions, resolutionOptions } from '../lib/optionSets';
import { Button, cn } from '../ui';
import {
  SETTINGS_GROUP,
  SETTINGS_GROUP_LABEL,
  SETTINGS_OPTION,
  SETTINGS_OPTION_ACTIVE,
  SETTINGS_OPTION_CARD,
  SETTINGS_OPTION_GRID,
} from './toolSettingsClasses';

/**
 * 高级设置浮层（比例 + 画质）—— 工具页通用能力。
 *
 * 2026-10-19 抽取。此前同一段「点击展开 → 比例网格 → 画质网格」在
 * ToolShell + ProductKit / ViralClone / FreeCreation / ProductDetail / MultiFusion 共 5 处重复。
 *
 * 各页差异用 props 表达，而不是各写一份 JSX：
 * - `showRatio` / `showResolution`  —— 线上实拍部分页面只展示其中一组
 * - `resolutionTitle`              —— 分组标题，默认显示输出分辨率与积分消耗
 * - `withHeader`                   —— 线上实拍 free-creation 的浮层带头部与关闭按钮
 */

export interface ToolSettingsPopoverProps {
  open: boolean;
  onToggle: () => void;
  /** showRatio 为 false 时可不传（线上实拍该页无比例档，如 product-detail） */
  ratio?: string;
  onRatioChange?: (v: string) => void;
  resolution: string;
  onResolutionChange: (v: string) => void;
  /**
   * 当前能力 id。用于判断 4K 档位是否可选 —— 只有该能力此刻有云端通道
   * （`runtime.remoteAvailable`）才放开；不传按不可用处理。
   */
  capabilityId?: string;
  /**
   * 所选模型的 `imageResolution` 可取档位（`capabilitySpec.options.imageResolution.values`）。
   * 提供时优先按它禁用不支持的档位，避免「界面可选 4K、提交后被拒或降档」。
   */
  resolutionValues?: readonly unknown[] | null;
  showRatio?: boolean;
  showResolution?: boolean;
  /** 分组标题（默认即线上实拍取值）。副文由 `lib/optionSets.resolutionOptions()` 统一给出，不另开覆盖口子 */
  resolutionTitle?: string;
  /**
   * 浮层容器追加的类名。线上实拍 free-creation 用 `fc-settings-popover` + 专属头部
   * （1:1 实拍值，不并入通用头部），故头部做成可覆盖而非开关。
   */
  popoverClassName?: string;
  /** 自定义浮层头部（优先级高于 withHeader） */
  header?: ReactNode;
  /** 浮层容器的 role/aria（free-creation 线上实拍为 dialog） */
  popoverRole?: string;
  popoverAriaLabel?: string;
  onClose?: () => void;
  /**
   * 模型选择器（P5）。由 `ModelPicker` 提供，渲染在比例 / 画质之上。
   *
   * 放在高级设置里而不是提交区：工具页的左栏宽度固定，再加一行常驻控件会挤掉
   * 上传区；而「换模型 = 换价」与画质档位是同一类决策，放在一起用户才会同时看到。
   */
  modelPicker?: ReactNode;
}

const SETTINGS_SUMMARY =
  'h-[34px] w-full cursor-pointer items-center gap-2 rounded-[7px] border-0 bg-card px-2.5 text-left text-xs text-[color:var(--text-muted)] enabled:hover:bg-[var(--surface-soft)] enabled:hover:text-[color:var(--text-muted)] focus-visible:outline-none';
const SETTINGS_LABEL = 'mr-auto text-xs font-semibold text-[color:var(--tool-settings-label)]';
const SETTINGS_CHIP =
  'inline-flex h-7 items-center whitespace-nowrap rounded-[5px] border border-[var(--border-soft)] bg-card px-[9px] text-xs text-[color:var(--tool-settings-chip)]';

export function ToolSettingsPopover({
  open,
  onToggle,
  ratio,
  onRatioChange,
  resolution,
  onResolutionChange,
  capabilityId,
  resolutionValues,
  showRatio = true,
  showResolution = true,
  // 各页不再各自传值 —— 单处定义，保证术语一致。
  resolutionTitle = '输出分辨率与积分消耗',
  popoverClassName,
  header,
  popoverRole,
  popoverAriaLabel,
  onClose,
  modelPicker,
}: ToolSettingsPopoverProps) {
  const shellRef = useRef<HTMLDivElement>(null);

  // 浮层是绝对定位的展开面板，不是 Modal；补上用户对浮层的通用预期：
  // 点面板外或按 Esc 都能收起，避免移动端只能再点一次「高级设置」。
  useEffect(() => {
    if (!open) return;
    const close = () => (onClose ?? onToggle)();
    const onPointerDown = (event: PointerEvent) => {
      if (shellRef.current?.contains(event.target as Node)) return;
      close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, onToggle, open]);

  if (!showRatio && !showResolution && !modelPicker) return null;

  return (
    <div data-slot="tool-settings" className="relative" ref={shellRef}>
      <Button
        variant="ghost"
        data-testid="tool-settings-trigger"
        className={SETTINGS_SUMMARY}
        aria-expanded={open}
        onClick={onToggle}
      >
        <span data-slot="tool-settings-label" className={SETTINGS_LABEL}>
          高级设置
        </span>
        {showRatio && ratio && (
          <span
            data-slot="tool-settings-chip"
            data-testid="tool-settings-ratio"
            className={SETTINGS_CHIP}
          >
            比例 {ratioLabel(ratio)}
          </span>
        )}
        {showResolution && (
          <span data-slot="tool-settings-chip" className={SETTINGS_CHIP}>
            画质 {resolution.toUpperCase()}
          </span>
        )}
        <ChevronDown
          size={15}
          data-slot="tool-settings-chevron"
          className={cn(
            'size-[15px] shrink-0 text-[color:var(--text-muted)] transition-transform duration-150',
            open && 'rotate-180',
          )}
        />
      </Button>

      {open && (
        <div
          data-slot="tool-settings-popover"
          className={cn(
            'absolute bottom-[calc(100%+8px)] left-0 z-40 grid w-full max-w-full rounded-[var(--radius-panel)] bg-card px-4 py-[17px] shadow-[var(--shadow-tool-popover)] [@media(max-width:640px)]:max-h-[calc(100dvh-140px)] [@media(max-width:640px)]:w-[min(400px,calc(100vw-48px))] [@media(max-width:640px)]:overflow-y-auto [@media(max-width:640px)]:px-3',
            popoverClassName,
          )}
          {...(popoverRole ? { role: popoverRole } : {})}
          {...(popoverAriaLabel ? { 'aria-label': popoverAriaLabel } : {})}
        >
          {header ?? (
            <div className="mb-4 flex min-h-6 items-center justify-between gap-3">
              <h2 className="m-0 text-base leading-5 font-bold text-[color:var(--text-2)]">
                高级设置
              </h2>
              <Button
                variant="ghost"
                className="grid size-6 flex-none place-items-center p-0 text-[color:var(--text-4)] enabled:hover:bg-transparent enabled:hover:text-[color:var(--text-strong)]"
                aria-label="关闭高级设置"
                title="关闭"
                onClick={onClose ?? onToggle}
              >
                <X size={18} className="size-[18px]" />
              </Button>
            </div>
          )}
          <div className="grid">
            {modelPicker}
            {showRatio && (
              <div data-slot="tool-settings-group" className={SETTINGS_GROUP}>
                <strong data-slot="tool-settings-group-label" className={SETTINGS_GROUP_LABEL}>
                  图片比例
                </strong>
                <div className="grid grid-cols-4 gap-2.5">
                  {ratioOptions(capabilityId).map((o) => {
                    const v = String(o.value);
                    return (
                      <Button
                        key={v}
                        variant="ghost"
                        data-testid="tool-ratio-option"
                        className={cn(
                          SETTINGS_OPTION,
                          'flex h-[39px] items-center justify-center p-0 text-[13px] text-[color:var(--text-muted)] enabled:hover:text-brand',
                          v === ratio && SETTINGS_OPTION_ACTIVE,
                        )}
                        aria-pressed={v === ratio}
                        onClick={() => onRatioChange?.(v)}
                      >
                        <small className="text-[13px] leading-[13px]">
                          {shortRatioLabel(o.label, v)}
                        </small>
                      </Button>
                    );
                  })}
                </div>
              </div>
            )}
            {showResolution && (
              <div data-slot="tool-settings-group" className={SETTINGS_GROUP}>
                <strong data-slot="tool-settings-group-label" className={SETTINGS_GROUP_LABEL}>
                  {resolutionTitle}
                </strong>
                <div className={SETTINGS_OPTION_GRID}>
                  {resolutionOptions(capabilityId, resolutionValues).map((o) => (
                    <Button
                      key={String(o.value)}
                      variant="ghost"
                      data-testid="tool-resolution-option"
                      className={cn(
                        SETTINGS_OPTION,
                        SETTINGS_OPTION_CARD,
                        o.value === resolution && SETTINGS_OPTION_ACTIVE,
                      )}
                      aria-pressed={o.value === resolution}
                      disabled={o.disabled}
                      title={o.disabled ? o.disabledReason : undefined}
                      onClick={() => onResolutionChange(String(o.value))}
                    >
                      {/* 卡片主文保留短档位，具体像素值放在副文。 */}
                      <strong className="max-w-full text-center text-[13px] leading-[19px] font-medium [overflow-wrap:anywhere]">
                        {shortResolutionLabel(o.value, o.label)}
                      </strong>
                      <span className="max-w-full text-center text-xs leading-4 text-[color:var(--tool-resolution-sub)] [overflow-wrap:anywhere]">
                        {o.sub}
                      </span>
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ratioLabel(value: string): string {
  return value === 'original' ? '原比例' : value;
}

/**
 * 比例卡文案：原比例用中文，其余沿用后端 label/value。
 *
 * 线上实拍高级设置摘要与卡片都显示「原比例」，不能把内部枚举值 original
 * 直接暴露给用户。
 */
function shortRatioLabel(label: string | undefined, value: string): string {
  return label?.trim() || ratioLabel(value);
}

/**
 * 分辨率卡的短档位文案。
 *
 * 线上实拍 `.image-output-resolution-option strong` 里只有 `1K` / `2K` / `4K`，
 * 尺寸说明在 `span`（11px 灰字）。后端 `QUALITY_OPTIONS` 的 label 是
 * `1K (1024px)` —— 直接塞进 116px 宽的卡片会折行，故这里按取值缩写；
 * 取值不是 `Nk` 形态时原样回落到 label，不臆造缩写。
 */
function shortResolutionLabel(value: unknown, fallback: string): string {
  const v = String(value);
  return /^\d+k$/i.test(v) ? v.toUpperCase() : fallback;
}
