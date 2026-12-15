import type { UploadedImage } from './components';
import {
  Checkbox,
  cn,
  Field,
  FieldLabel,
  FieldLegend,
  FieldSet,
  RadioGroup,
  RadioGroupItem,
  SectionCard,
  Textarea,
  ToolCard,
  ToolGenerationSubmitBar,
  ToolImageDropzone,
} from './components';
import {
  BACKGROUND_OPTIONS,
  CAPTION_MAX_LENGTH,
  COMPLETION_OPTIONS,
  DISPLAY_OPTIONS,
  ITEM_OPTIONS,
  LIGHTING_OPTIONS,
  MAX_IMAGES,
  NOTE_MAX_LENGTH,
  ORIENTATION_OPTIONS,
  OUTPUT_OPTIONS,
  PRESERVE_OPTIONS,
  PRESENTATION_OPTIONS,
} from './constants';

export interface OutfitFlatLayLeftProps {
  images: UploadedImage[];
  uploadMax: number;
  uploading: boolean;
  onFiles: (files: FileList | File[]) => void;
  onRemove: (id: string) => void;
  onOpenLibrary: () => void;
  onOpenMobile: () => void;
  selectedItems: string[];
  onToggleItem: (value: string, checked: boolean) => void;
  displayMethod: string;
  onDisplayMethodChange: (value: string) => void;
  orientation: string;
  onOrientationChange: (value: string) => void;
  presentation: string;
  onPresentationChange: (value: string) => void;
  lighting: string;
  onLightingChange: (value: string) => void;
  outputMode: string;
  onOutputModeChange: (value: string) => void;
  completion: string;
  onCompletionChange: (value: string) => void;
  background: string;
  onBackgroundChange: (value: string) => void;
  preserve: string[];
  onTogglePreserve: (value: string, checked: boolean) => void;
  description: string;
  onDescriptionChange: (value: string) => void;
  caption: string;
  onCaptionChange: (value: string) => void;
  ratio: string;
  onRatioChange: (value: string) => void;
  resolution: string;
  onResolutionChange: (value: string) => void;
  settingsOpen: boolean;
  onToggleSettings: () => void;
  submitting: boolean;
  submitDisabled: boolean;
  submitHint?: string;
  creditLabel?: string | null;
  onModelQuoteChange: (credits: number | null) => void;
  onSubmit: () => void;
}

const CARD = 'border-[var(--border-soft)] bg-card';
const LABEL = 'text-xs font-semibold leading-5 text-[color:var(--wb-text)]';
const HELP = 'mt-2 mb-0 text-xs leading-5 text-[color:var(--text-desc)]';

type FlatOption = { value: string | number; label: string; description?: string };

const OPTION_FIELD =
  'w-auto min-w-0 rounded-[var(--radius-control)] border border-[var(--border-soft)] bg-[var(--surface)] px-2 py-1.5 text-xs text-[color:var(--wb-text)] transition-colors hover:border-[var(--brand-light)] hover:bg-[var(--brand-bg)] has-[[data-state=checked]]:border-[var(--brand)] has-[[data-state=checked]]:bg-[var(--brand-bg)]';
const OPTION_LABEL = 'min-w-0 flex-1 cursor-pointer';
const OPTION_DESCRIPTION = 'mt-0.5 block text-xs leading-4 text-[color:var(--text-desc)]';

function RadioOptionGroup({
  options,
  value,
  onChange,
  ariaLabel,
  idPrefix,
  className = 'flex flex-wrap gap-2',
  legendClassName = 'sr-only',
  optionClassName,
}: {
  options: readonly FlatOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  idPrefix: string;
  className?: string;
  legendClassName?: string;
  optionClassName?: string;
}) {
  return (
    <FieldSet className="gap-0">
      <FieldLegend variant="label" className={legendClassName}>
        {ariaLabel}
      </FieldLegend>
      <RadioGroup value={value} onValueChange={onChange} aria-label={ariaLabel} className={className}>
        {options.map((option) => {
          const value = String(option.value);
          const id = `${idPrefix}-${value}`;
          return (
            <Field
              key={value}
              orientation="horizontal"
              className={cn(OPTION_FIELD, optionClassName)}
            >
              <RadioGroupItem value={value} id={id} aria-label={option.label} />
              <FieldLabel htmlFor={id} className={OPTION_LABEL}>
                <span className="block font-medium">{option.label}</span>
                {option.description && <span className={OPTION_DESCRIPTION}>{option.description}</span>}
              </FieldLabel>
            </Field>
          );
        })}
      </RadioGroup>
    </FieldSet>
  );
}

function CheckboxOptionGroup({
  options,
  selected,
  onChange,
  ariaLabel,
  idPrefix,
  disabledValues = [],
}: {
  options: readonly FlatOption[];
  selected: readonly string[];
  onChange: (value: string, checked: boolean) => void;
  ariaLabel: string;
  idPrefix: string;
  disabledValues?: readonly string[];
}) {
  return (
    <FieldSet className="gap-0">
      <FieldLegend variant="label" className="sr-only">
        {ariaLabel}
      </FieldLegend>
      <div className="grid grid-cols-3 gap-2">
        {options.map((option) => {
          const value = String(option.value);
          const id = `${idPrefix}-${value}`;
          const disabled = disabledValues.includes(value);
          return (
            <Field
              key={value}
              orientation="horizontal"
              data-disabled={disabled || undefined}
              className={cn(OPTION_FIELD, 'gap-1.5', disabled && 'cursor-not-allowed opacity-60')}
            >
              <Checkbox
                id={id}
                checked={selected.includes(value)}
                disabled={disabled}
                onCheckedChange={(next) => onChange(value, next === true)}
                aria-label={option.label}
              />
              <FieldLabel htmlFor={id} className={cn(OPTION_LABEL, disabled && 'cursor-not-allowed')}>
                {option.label}
              </FieldLabel>
            </Field>
          );
        })}
      </div>
    </FieldSet>
  );
}

export function OutfitFlatLayLeft({
  images,
  uploadMax,
  uploading,
  onFiles,
  onRemove,
  onOpenLibrary,
  onOpenMobile,
  selectedItems,
  onToggleItem,
  displayMethod,
  onDisplayMethodChange,
  orientation,
  onOrientationChange,
  presentation,
  onPresentationChange,
  lighting,
  onLightingChange,
  outputMode,
  onOutputModeChange,
  completion,
  onCompletionChange,
  background,
  onBackgroundChange,
  preserve,
  onTogglePreserve,
  description,
  onDescriptionChange,
  caption,
  onCaptionChange,
  ratio,
  onRatioChange,
  resolution,
  onResolutionChange,
  settingsOpen,
  onToggleSettings,
  submitting,
  submitDisabled,
  submitHint,
  creditLabel,
  onModelQuoteChange,
  onSubmit,
}: OutfitFlatLayLeftProps) {
  return (
    <aside className="flex h-full min-h-0 w-full min-w-0 flex-col gap-[var(--space-10)] max-[900px]:h-auto">
      {/* `relative` 让 sr-only 的 FieldLegend（position: absolute）以本滚动容器为包含块。
          否则它会按静态位置相对 body 定位，把整页文档高度撑到面板内容的底部，
          面板滚到顶后继续滚动会连锁滚动整个页面（表现为顶栏与内容整体被推走）。
          改样式前先用 `document.scrollingElement.scrollHeight` 复核：应等于视口高度。 */}
      <div className="relative flex min-h-0 flex-1 flex-col gap-[var(--space-10)] overflow-y-auto pr-1 max-[900px]:overflow-visible">
        <SectionCard className={CARD} title="上传穿搭图">
          <ToolImageDropzone
            title="上传图片"
            images={images}
            max={uploadMax || MAX_IMAGES}
            uploading={uploading}
            noun="穿搭图"
            onFiles={onFiles}
            onRemove={onRemove}
            onOpenLibrary={onOpenLibrary}
            onOpenMobile={onOpenMobile}
            emptyHint="支持 JPG / PNG / WebP，单张不超过 20MB，最多 3 张"
          />
          <p className={HELP}>
            请上传同一款产品的不同角度 / 细节图，不要混传不同类型产品。优先选择能展示商品全貌的清晰图片。
          </p>
        </SectionCard>

          <ToolCard title="要提取的单品" className={CARD}>
            <CheckboxOptionGroup
              options={ITEM_OPTIONS}
              selected={selectedItems}
              onChange={onToggleItem}
              ariaLabel="要提取的单品"
              idPrefix="outfit-item"
            />
            <p className={HELP}>默认不生成任何标志。未选择具体单品时由 AI 自主判断；勾一件出一张。</p>
          </ToolCard>

        <ToolCard title="展示方式" className={CARD}>
          <RadioOptionGroup options={DISPLAY_OPTIONS} value={displayMethod} onChange={onDisplayMethodChange} ariaLabel="展示方式" idPrefix="outfit-display" />
        </ToolCard>

        <ToolCard title="朝向依据" className={CARD}>
          <RadioOptionGroup options={ORIENTATION_OPTIONS} value={orientation} onChange={onOrientationChange} ariaLabel="朝向依据" idPrefix="outfit-orientation" />
          <p className={HELP}>上传图是背面，成图就出背面；是正面就出正面。不要把看不见的另一面脑补出来。</p>
        </ToolCard>

        <ToolCard title="呈现效果" className={CARD}>
          <RadioOptionGroup options={PRESENTATION_OPTIONS} value={presentation} onChange={onPresentationChange} ariaLabel="呈现效果" idPrefix="outfit-presentation" />
          <p className={HELP}>棚拍平光更干净；立体质感强调厚度和落影；立体拍摄更接近手机随手拍。</p>
        </ToolCard>

        <ToolCard title="布光" className={CARD}>
          <RadioOptionGroup options={LIGHTING_OPTIONS} value={lighting} onChange={onLightingChange} ariaLabel="布光" idPrefix="outfit-lighting" />
          <p className={HELP}>默认沿用呈现效果自带的光，衣服颜色跟着原图走。指定布光后会覆盖棚拍平光 / 立体质感 / 立体拍摄里的默认光线：侧光看织纹，柔光看颜色。不设景深、景别。</p>
        </ToolCard>

        <ToolCard title="输出形式" className={CARD}>
          <RadioOptionGroup
            options={OUTPUT_OPTIONS}
            value={outputMode}
            onChange={onOutputModeChange}
            ariaLabel="输出形式"
            idPrefix="outfit-output"
            className="grid gap-2"
            optionClassName="w-full items-start"
          />
        </ToolCard>

        <ToolCard title="遮挡补全强度" className={CARD}>
          <RadioOptionGroup
            options={COMPLETION_OPTIONS}
            value={completion}
            onChange={onCompletionChange}
            ariaLabel="遮挡补全强度"
            idPrefix="outfit-completion"
          />
          <p className={HELP}>被头发、手臂、包带压住的部分由 AI 补出来；挡得越多，档位调得越高。</p>
        </ToolCard>

        <ToolCard title="输出底色" className={CARD}>
          <RadioOptionGroup
            options={BACKGROUND_OPTIONS}
            value={background}
            onChange={onBackgroundChange}
            ariaLabel="输出底色"
            idPrefix="outfit-background"
          />
          <p className={HELP}>生成模型出不了透明底 PNG。需要透明底，请把成图再过一道「AI 抠图」。</p>
        </ToolCard>

        <ToolCard title="必须保留" className={CARD}>
          <CheckboxOptionGroup
            options={PRESERVE_OPTIONS}
            selected={preserve}
            onChange={onTogglePreserve}
            ariaLabel="必须保留"
            idPrefix="outfit-preserve"
          />
        </ToolCard>

        <ToolCard title="补充描述（选填）" className={CARD}>
          <Field>
            <Textarea
              id="outfit-description"
              aria-label="补充描述"
              value={description}
              maxLength={NOTE_MAX_LENGTH}
              rows={3}
              placeholder="描述希望保留的细节或特殊要求"
              onChange={(event) => onDescriptionChange(event.target.value)}
            />
          </Field>
        </ToolCard>

        <ToolCard title="配图文案（选填）" className={CARD}>
          <Field>
            <Textarea
              id="outfit-caption"
              aria-label="配图文案"
              value={caption}
              maxLength={CAPTION_MAX_LENGTH}
              rows={3}
              placeholder="留空则保持画面留白"
              onChange={(event) => onCaptionChange(event.target.value)}
            />
          </Field>
          <p className={HELP}>只使用你填写的文案，留空则不生成任何画面文字。</p>
        </ToolCard>
      </div>

      <ToolGenerationSubmitBar
        capability="outfit_flat_lay"
        generating={submitting}
        disabled={submitDisabled}
        label="生成实拍转平铺"
        creditLabel={creditLabel}
        hint={submitHint}
        settingsOpen={settingsOpen}
        onToggleSettings={onToggleSettings}
        ratio={ratio}
        onRatioChange={onRatioChange}
        resolution={resolution}
        onResolutionChange={onResolutionChange}
        onModelQuoteChange={onModelQuoteChange}
        settingsProps={{
          showRatio: true,
          showResolution: true,
        }}
        onSubmit={onSubmit}
      />
    </aside>
  );
}
