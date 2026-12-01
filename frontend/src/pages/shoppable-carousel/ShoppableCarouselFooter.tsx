import { CAPABILITY_ID } from './constants';
import { ModelPicker, ToolSettingsPopover, ToolSubmitBar } from './components';
import { ShoppableCarouselStepper } from './ShoppableCarouselStepper';
import { SC_FORM_FOOTER, SC_FOOTER_ROW } from './shoppableCarouselClasses';

interface ShoppableCarouselFooterProps {
  count: number;
  min: number;
  max: number;
  onCountChange: (value: number) => void;
  settingsOpen: boolean;
  onToggleSettings: () => void;
  ratio: string;
  onRatioChange: (value: string) => void;
  resolution: string;
  onResolutionChange: (value: string) => void;
  onModelQuoteChange: (credits: number | null) => void;
  generating: boolean;
  /** 表单不满足 / 能力不可用时禁用提交 */
  submitDisabled: boolean;
  /** 通道可用时才挂登录墙；不可用时保持真实文案 */
  guestLabel: string | undefined;
  creditLabel: string | null;
  hint: string | undefined;
  onSubmit: () => void;
}

/**
 * 左栏提交卡：张数与高级设置并排，下方是生成按钮。
 *
 * 卡内只有一行「张数 + 高级设置」+ 主按钮，避免多一行把提交卡撑高；
 * 卡片皮肤（白底 / 圆角 / 内边距）由页面 CSS 提供，与其它工具页一致。
 */
export function ShoppableCarouselFooter({
  count,
  min,
  max,
  onCountChange,
  settingsOpen,
  onToggleSettings,
  ratio,
  onRatioChange,
  resolution,
  onResolutionChange,
  onModelQuoteChange,
  generating,
  submitDisabled,
  guestLabel,
  creditLabel,
  hint,
  onSubmit,
}: ShoppableCarouselFooterProps) {
  return (
    <div className={SC_FORM_FOOTER}>
      <div className={SC_FOOTER_ROW}>
        <ShoppableCarouselStepper
          count={count}
          min={min}
          max={max}
          onCountChange={onCountChange}
        />
        <ToolSettingsPopover
          open={settingsOpen}
          onToggle={onToggleSettings}
          ratio={ratio}
          onRatioChange={onRatioChange}
          resolution={resolution}
          onResolutionChange={onResolutionChange}
          capabilityId={CAPABILITY_ID}
          showRatio={false}
          modelPicker={
            <ModelPicker
              capability={CAPABILITY_ID}
              options={{ ratio, resolution }}
              onQuoteChange={onModelQuoteChange}
            />
          }
        />
      </div>
      <ToolSubmitBar
        submitting={generating}
        disabled={submitDisabled}
        label="生成带货图文"
        guestLabel={guestLabel}
        creditLabel={creditLabel ?? undefined}
        hint={hint}
        onSubmit={onSubmit}
      />
    </div>
  );
}
