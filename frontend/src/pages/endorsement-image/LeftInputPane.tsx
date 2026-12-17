import {
  Field,
  FieldLabel,
  FieldLegend,
  FieldSet,
  RadioGroup,
  RadioGroupItem,
  SectionCard,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  ToolGenerationSubmitBar,
  ToolImageDropzone,
} from './components';
import {
  AGE_OPTIONS,
  CAPTION_MAX_LENGTH,
  DETAILS_MAX_LENGTH,
  ETHNICITY_OPTIONS,
  FOCUS_OPTIONS,
  GENDER_OPTIONS,
  INTERACTION_OPTIONS,
  LAYOUT_OPTIONS,
  MARKET_OPTIONS,
  MAX_PRODUCT_IMAGES,
  MAX_QUANTITY,
  PERSONA_OPTIONS,
  PRODUCT_TYPE_OPTIONS,
  SCENE_OPTIONS,
} from './constants';
import type { UploadedImage } from './components';

type Option = { value: string | number; label: string };

export interface EndorsementImageLeftProps {
  productImages: UploadedImage[];
  personReferenceImages: UploadedImage[];
  productUploading: boolean;
  personUploading: boolean;
  onProductFiles: (files: FileList | File[]) => void;
  onPersonFiles: (files: FileList | File[]) => void;
  onRemoveProduct: (id: string) => void;
  onRemovePerson: (id: string) => void;
  onOpenProductLibrary: () => void;
  onOpenPersonLibrary: () => void;
  onOpenProductMobile: () => void;
  onOpenPersonMobile: () => void;
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  details: string;
  caption: string;
  onDetailsChange: (value: string) => void;
  onCaptionChange: (value: string) => void;
  settingsOpen: boolean;
  onToggleSettings: () => void;
  ratio: string;
  resolution: string;
  onRatioChange: (value: string) => void;
  onResolutionChange: (value: string) => void;
  onModelQuoteChange: (credits: number | null) => void;
  submitting: boolean;
  submitDisabled: boolean;
  submitHint?: string;
  creditLabel?: string | null;
  onSubmit: () => void;
}

const CARD = 'border-[var(--border-soft)] bg-card';
const HELP = 'mt-2 mb-0 text-xs leading-5 text-[color:var(--text-desc)]';
const OPTION =
  'w-auto min-w-0 rounded-[var(--radius-control)] border border-[var(--border-soft)] bg-[var(--surface)] px-2 py-1.5 text-xs text-[color:var(--wb-text)] transition-colors hover:border-[var(--brand-light)] hover:bg-[var(--brand-bg)] has-[[data-state=checked]]:border-[var(--brand)] has-[[data-state=checked]]:bg-[var(--brand-bg)]';

function RadioOptions({
  title,
  options,
  value,
  onChange,
  idPrefix,
}: {
  title: string;
  options: readonly Option[];
  value: string;
  onChange: (value: string) => void;
  idPrefix: string;
}) {
  return (
    <FieldSet className="gap-0">
      <FieldLegend variant="label" className="sr-only">
        {title}
      </FieldLegend>
      <RadioGroup value={value} onValueChange={onChange} aria-label={title} className="flex flex-wrap gap-2">
        {options.map((option) => {
          const optionValue = String(option.value);
          const id = `${idPrefix}-${optionValue}`;
          return (
            <Field key={optionValue} orientation="horizontal" className={OPTION}>
              <RadioGroupItem value={optionValue} id={id} aria-label={option.label} />
              <FieldLabel htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
                {option.label}
              </FieldLabel>
            </Field>
          );
        })}
      </RadioGroup>
    </FieldSet>
  );
}

function SelectField({
  title,
  options,
  value,
  onChange,
  id,
}: {
  title: string;
  options: readonly Option[];
  value: string;
  onChange: (value: string) => void;
  id: string;
}) {
  return (
    <Field>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} aria-label={title}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map((option) => (
              <SelectItem key={String(option.value)} value={String(option.value)}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  );
}

export function EndorsementImageLeft({
  productImages,
  personReferenceImages,
  productUploading,
  personUploading,
  onProductFiles,
  onPersonFiles,
  onRemoveProduct,
  onRemovePerson,
  onOpenProductLibrary,
  onOpenPersonLibrary,
  onOpenProductMobile,
  onOpenPersonMobile,
  values,
  onChange,
  details,
  caption,
  onDetailsChange,
  onCaptionChange,
  settingsOpen,
  onToggleSettings,
  ratio,
  resolution,
  onRatioChange,
  onResolutionChange,
  onModelQuoteChange,
  submitting,
  submitDisabled,
  submitHint,
  creditLabel,
  onSubmit,
}: EndorsementImageLeftProps) {
  return (
    <aside className="flex h-full min-h-0 w-full min-w-0 flex-col gap-[var(--space-10)] max-[900px]:h-auto">
      <div className="relative flex min-h-0 flex-1 flex-col gap-[var(--space-10)] overflow-y-auto pr-1 max-[900px]:overflow-visible">
        <SectionCard className={CARD}>
          <ToolImageDropzone
            title="上传商品图"
            images={productImages}
            max={MAX_PRODUCT_IMAGES}
            uploading={productUploading}
            noun="商品图"
            onFiles={onProductFiles}
            onRemove={onRemoveProduct}
            onOpenLibrary={onOpenProductLibrary}
            onOpenMobile={onOpenProductMobile}
            emptyHint="最多上传 6 张商品图，建议覆盖正面、侧面和细节"
          />
          <p className={HELP}>商品外形、材质、颜色和 LOGO 会按商品图锁定；请不要混传不同商品。</p>
        </SectionCard>

        <SectionCard className={CARD}>
          <ToolImageDropzone
            title="人物 / 姿势参考图"
            required={false}
            images={personReferenceImages}
            max={1}
            uploading={personUploading}
            noun="人物参考图"
            single
            showCount={false}
            onFiles={onPersonFiles}
            onRemove={onRemovePerson}
            onOpenLibrary={onOpenPersonLibrary}
            onOpenMobile={onOpenPersonMobile}
            emptyHint="选填 1 张，只参考人物气质、姿势与排版"
          />
          <p className={HELP}>只参考人物气质、姿势和排版，不会换成参考图里的商品。</p>
        </SectionCard>

        <SectionCard className={CARD} title="产品类型">
          <RadioOptions
            title="产品类型"
            options={PRODUCT_TYPE_OPTIONS}
            value={values.productType}
            onChange={(value) => onChange('productType', value)}
            idPrefix="endorsement-product-type"
          />
        </SectionCard>

        <SectionCard className={CARD} title="互动方式">
          <RadioOptions title="互动方式" options={INTERACTION_OPTIONS} value={values.interaction} onChange={(value) => onChange('interaction', value)} idPrefix="endorsement-interaction" />
        </SectionCard>

        <SectionCard className={CARD} title="人物特点">
          <RadioOptions title="人物特点" options={PERSONA_OPTIONS} value={values.persona} onChange={(value) => onChange('persona', value)} idPrefix="endorsement-persona" />
        </SectionCard>

        <SectionCard className={CARD} title="场景背景">
          <RadioOptions title="场景背景" options={SCENE_OPTIONS} value={values.scene} onChange={(value) => onChange('scene', value)} idPrefix="endorsement-scene" />
        </SectionCard>

        <SectionCard className={CARD} title="排版方式">
          <RadioOptions title="排版方式" options={LAYOUT_OPTIONS} value={values.layout} onChange={(value) => onChange('layout', value)} idPrefix="endorsement-layout" />
        </SectionCard>

        <SectionCard className={CARD} title="人种肤色">
          <RadioOptions title="人种肤色" options={ETHNICITY_OPTIONS} value={values.ethnicity} onChange={(value) => onChange('ethnicity', value)} idPrefix="endorsement-ethnicity" />
        </SectionCard>

        <SectionCard className={CARD} title="性别风格">
          <RadioOptions title="性别风格" options={GENDER_OPTIONS} value={values.gender} onChange={(value) => onChange('gender', value)} idPrefix="endorsement-gender" />
        </SectionCard>

        <SectionCard className={CARD} title="年龄特点">
          <RadioOptions title="年龄特点" options={AGE_OPTIONS} value={values.age} onChange={(value) => onChange('age', value)} idPrefix="endorsement-age" />
        </SectionCard>

        <SectionCard className={CARD} title="展示重点">
          <RadioOptions title="展示重点" options={FOCUS_OPTIONS} value={values.focus} onChange={(value) => onChange('focus', value)} idPrefix="endorsement-focus" />
        </SectionCard>

        <SectionCard className={CARD} title="目标市场">
          <RadioOptions title="目标市场" options={MARKET_OPTIONS} value={values.market} onChange={(value) => onChange('market', value)} idPrefix="endorsement-market" />
        </SectionCard>

        <SectionCard className={CARD} title="细节补充（选填）">
          <Textarea
            aria-label="细节补充"
            value={details}
            maxLength={DETAILS_MAX_LENGTH}
            rows={4}
            placeholder="如：手持使用中、居家沙发、产品正面完整看见、不要明星脸"
            onChange={(event) => onDetailsChange(event.target.value)}
          />
        </SectionCard>

        <SectionCard className={CARD} title="配图文案（选填）">
          <Textarea
            aria-label="配图文案"
            value={caption}
            maxLength={CAPTION_MAX_LENGTH}
            rows={3}
            placeholder="留空则保持画面留白"
            onChange={(event) => onCaptionChange(event.target.value)}
          />
          <p className={HELP}>只使用你填写的文案，留空则不生成画面文字。</p>
        </SectionCard>

        <SectionCard className={CARD} title="生成套数">
          <SelectField
            title="生成套数"
            options={Array.from({ length: MAX_QUANTITY }, (_, index) => ({ value: index + 1, label: `${index + 1} 套` }))}
            value={values.quantity}
            onChange={(value) => onChange('quantity', value)}
            id="endorsement-quantity"
          />
        </SectionCard>
      </div>

      <ToolGenerationSubmitBar
        capability="endorsement_image"
        generating={submitting}
        disabled={submitDisabled}
        label="生成代言图"
        creditLabel={creditLabel}
        hint={submitHint}
        settingsOpen={settingsOpen}
        onToggleSettings={onToggleSettings}
        ratio={ratio}
        onRatioChange={onRatioChange}
        resolution={resolution}
        onResolutionChange={onResolutionChange}
        onModelQuoteChange={onModelQuoteChange}
        settingsProps={{ showRatio: true, showResolution: true }}
        onSubmit={onSubmit}
      />
    </aside>
  );
}
