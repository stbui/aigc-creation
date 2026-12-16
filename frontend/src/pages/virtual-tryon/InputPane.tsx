import {
  Checkbox,
  TextInput,
  SectionCard,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  ToolImageDropzone,
  ToolSubmitBar,
  cn,
} from './components';
import {
  BRIEF_MAX,
  BRIEF_VOCABULARY,
  EXTRA_DESCRIPTION_VOCABULARY,
  MODEL_DESC_MAX,
  MODEL_DESC_PLACEHOLDER,
  MODEL_MODES,
  PHOTO_CONTROLS,
  PRODUCT_MAX,
  REFERENCE_MAX,
  STYLE_PRESETS,
  type ModelMode,
} from './constants';
import type { VirtualTryonController } from './hooks';
import {
  VT_FIELD,
  VT_FIELD_ERROR,
  VT_FIELD_GRID,
  VT_FIELD_HINT,
  VT_FIELD_LABEL,
  VT_FORM_CARD,
  VT_FORM_SCROLL,
  VT_LEFT_PANE,
  VT_MODE_DESC,
  VT_MODE_OPTION,
  VT_MODE_OPTION_ACTIVE,
  VT_MODE_TITLE,
  VT_TOGGLE_COPY,
  VT_TOGGLE_ROW,
  VT_TRIGGER,
} from './classes';

interface InputPaneProps {
  controller: VirtualTryonController;
}

const REQUIRED_STAR = <span className="text-[color:var(--danger-text)]">*</span>;

function FieldLabel({ children, required }: { children: string; required?: boolean }) {
  return (
    <span className={VT_FIELD_LABEL}>
      {children}
      {required ? REQUIRED_STAR : null}
    </span>
  );
}

/** 左栏：商品图 → 卖点 → 摄影控制 → 模特 → 画面取向。 */
export function InputPane({ controller }: InputPaneProps) {
  const { form, setField, product, reference, errors, ai } = controller;
  const productHint = `同一款商品的不同角度 / 细节，最多 ${PRODUCT_MAX} 张；先传整件挂拍或平铺`;
  const referenceHint = `模特参考决定「谁穿」，最多 ${REFERENCE_MAX} 张；原有衣物会被整件替换`;

  return (
    <aside className={VT_LEFT_PANE} data-testid="virtual-tryon-input-pane">
      <div className={VT_FORM_CARD}>
        <div className={VT_FORM_SCROLL}>
          <SectionCard title={<>商品图 {REQUIRED_STAR}</>}>
            <div data-role="product-upload">
              <ToolImageDropzone
                title="上传商品图"
                noun="商品图"
                required
                images={product.images}
                max={PRODUCT_MAX}
                uploading={product.uploading}
                onFiles={(files) => void product.uploadFiles(files)}
                onRemove={product.removeImage}
                onOpenLibrary={product.library.openLibrary}
                onOpenMobile={product.mobile.openMobile}
                emptyHint={productHint}
              />
            </div>
            <ul className="m-0 mt-2 grid list-none gap-1 p-0">
              <li className={VT_FIELD_HINT}>成图只穿你上传的这一件；不要把裁切特写当成整件。</li>
              <li className={VT_FIELD_HINT}>多张必须是同一件，避免混传导致 AI 识别混乱。</li>
              <li className={VT_FIELD_HINT}>
                商品卖点写清品类、面料家族与有袖无袖；图上没有的附件不要写。
              </li>
            </ul>
          </SectionCard>

          <SectionCard title="商品卖点 & 要求">
            <TextInput
              value={form.brief}
              maxLength={BRIEF_MAX}
              rows={5}
              placeholder="写清产品名称、核心卖点、适用人群、期望场景、款式与下装细节。"
              aria-label="商品卖点与要求"
              onValueChange={setField.brief}
              aiWrite={{
                disabled: ai.writing !== null || product.images.length === 0,
                loading: ai.writing === 'brief',
                onGenerate: ai.writeBrief,
                onBeforeReplace: ai.confirmReplaceBrief,
                successMessage: '商品卖点已写入，可继续编辑。',
              }}
              vocabulary={{ items: BRIEF_VOCABULARY, separator: '、' }}
            />
            <p className={VT_FIELD_HINT}>
              建议写明产品名称、核心卖点、适用人群、期望场景与具体参数；款式写清品类、有袖 / 无袖、面料家族、拼接、抽褶、肩带、领型及图中可见的拉链 / 袢带。下装补充裤型 / 裙型、长度、腰头，以及满印花色或纯色和颜色名。
            </p>
            {errors.brief && <p className={VT_FIELD_ERROR}>{errors.brief}</p>}
          </SectionCard>

          <SectionCard title="专业摄影控制（机位 / 景别 / 布光 / 镜头 / 景深 / 背景）">
            <div className={VT_FIELD_GRID}>
              {PHOTO_CONTROLS.map((control) => (
                <div key={control.key} className={VT_FIELD}>
                  <FieldLabel>{control.label}</FieldLabel>
                  <Select
                    value={form[control.key]}
                    onValueChange={(value) => setField[control.key](value)}
                  >
                    <SelectTrigger className={VT_TRIGGER} aria-label={control.label}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {control.options.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
            <p className={cn(VT_FIELD_HINT, 'm-0')}>
              「沿用主图」保真优先；「跟参考图」只在参考模特模式下有意义。
            </p>
          </SectionCard>

          <SectionCard title="参考模特">
            <div className="grid gap-2">
              {MODEL_MODES.map((mode) => {
                const active = form.mode === mode.value;
                return (
                  <button
                    key={mode.value}
                    type="button"
                    aria-pressed={active}
                    data-testid={`mode-${mode.value}`}
                    className={active ? VT_MODE_OPTION_ACTIVE : VT_MODE_OPTION}
                    onClick={() => setField.mode(mode.value as ModelMode)}
                  >
                    <span className={VT_MODE_TITLE}>{mode.label}</span>
                    <span className={VT_MODE_DESC}>{mode.description}</span>
                  </button>
                );
              })}
            </div>

            {form.mode === 'reference' && (
              <div data-role="reference-upload" className="mt-3">
                <ToolImageDropzone
                  title="上传模特参考图"
                  noun="模特参考图"
                  required
                  single
                  images={reference.images}
                  max={REFERENCE_MAX}
                  uploading={reference.uploading}
                  onFiles={(files) => void reference.uploadFiles(files)}
                  onRemove={reference.removeImage}
                  onOpenLibrary={reference.library.openLibrary}
                  onOpenMobile={reference.mobile.openMobile}
                  emptyHint={referenceHint}
                />
                {errors.reference && (
                  <p className={VT_FIELD_ERROR} role="alert">
                    {errors.reference}
                  </p>
                )}
              </div>
            )}

            <div className={cn(VT_FIELD, 'mt-3')}>
              <FieldLabel>额外描述</FieldLabel>
              <TextInput
                value={form.modelDescription}
                maxLength={MODEL_DESC_MAX}
                rows={4}
                placeholder={MODEL_DESC_PLACEHOLDER}
                aria-label="额外描述"
                onValueChange={setField.modelDescription}
                showCount
                aiWrite={{
                  disabled:
                    ai.writing !== null ||
                    (form.mode === 'reference'
                      ? reference.images.length === 0
                      : product.images.length === 0),
                  loading: ai.writing === 'model',
                  onGenerate: ai.writeModel,
                  onBeforeReplace: ai.confirmReplaceModel,
                  successMessage: '额外描述已写入，可继续编辑。',
                }}
                vocabulary={{ items: EXTRA_DESCRIPTION_VOCABULARY, separator: '；' }}
              />
              <p className={cn(VT_FIELD_HINT, 'm-0')}>
                只写模特身份、身材、姿态与场景；面料和款式请写在商品卖点。
              </p>
              {errors.modelDescription && (
                <p className={VT_FIELD_ERROR}>{errors.modelDescription}</p>
              )}
            </div>

            <div className={cn(VT_TOGGLE_ROW, 'mt-3')}>
              <div className={VT_TOGGLE_COPY}>
                <label htmlFor="vt-keep-consistency" className={VT_FIELD_LABEL}>
                  模特和场景一致
                </label>
                <span className={VT_FIELD_HINT}>同组图片尽量保持模特身份与场景一致。</span>
              </div>
              <Switch
                id="vt-keep-consistency"
                checked={form.keepConsistency}
                onCheckedChange={(checked) => setField.keepConsistency(checked)}
              />
            </div>
            <label className={cn(VT_TOGGLE_ROW, 'mt-2 cursor-pointer')}>
              <div className={VT_TOGGLE_COPY}>
                <span className={VT_FIELD_LABEL}>人物 / 商品结构保真</span>
                <span className={VT_FIELD_HINT}>
                  减少多手多脚、比例失衡，商品形态、Logo 与文字无故改变。
                </span>
              </div>
              <Checkbox
                checked={form.preserveStructure}
                onCheckedChange={(checked) => setField.preserveStructure(checked === true)}
                aria-label="人物 / 商品结构保真"
              />
            </label>
          </SectionCard>

          <SectionCard title="画面取向">
            <div className="grid gap-2">
              {STYLE_PRESETS.map((style) => {
                const active = form.style === style.value;
                return (
                  <button
                    key={style.value}
                    type="button"
                    aria-pressed={active}
                    className={active ? VT_MODE_OPTION_ACTIVE : VT_MODE_OPTION}
                    onClick={() => setField.style(style.value)}
                  >
                    <span className={VT_MODE_TITLE}>{style.label}</span>
                    <span className={VT_MODE_DESC}>{style.description}</span>
                  </button>
                );
              })}
            </div>
          </SectionCard>
        </div>
        <ToolSubmitBar
          submitting={false}
          disabled
          label="立即生成"
          onSubmit={() => undefined}
        />
      </div>
    </aside>
  );
}

