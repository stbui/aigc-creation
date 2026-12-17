import { useState } from 'react';
import { Eye, Maximize, Maximize2, Minus, Plus, Sparkles } from 'lucide-react';
import { createPortal } from 'react-dom';
import { PrintDesignWriter } from './PrintDesignWriter';
import { ImageLightbox } from '~/components/ImageLightbox';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Textarea,
} from '~/ui';
import { AnnotationCanvas } from './AnnotationCanvas';
import { COLOR_GROUPS, findColorName } from './schema-colors';
import {
  SCHEMA_RATIO_BOX,
  filterFieldOptions,
  isFieldDisabled,
} from './schema-logic';
import type {
  SchemaField,
  SchemaOption,
  SchemaTool,
  SchemaValue,
  SchemaValues,
} from './schema-types';

interface Props {
  tool: SchemaTool;
  field: SchemaField;
  value: SchemaValue | undefined;
  values: SchemaValues;
  error?: string;
  maskImageUrl?: string;
  hasImages: boolean;
  hideLabel?: boolean;
  onChange: (value: SchemaValue) => void;
}

const COLOR_PRESETS = ['#111111', '#ffffff', '#c0392b', '#2f6fed', '#2e8b57', '#f4a6b8', '#d9c7a3', '#8e8e93'];

function isSelected(value: SchemaValue | undefined, option: SchemaOption) {
  return Array.isArray(value) ? value.includes(option.label) : value === option.label;
}

function FieldHeader({ field }: { field: SchemaField }) {
  return (
    <div className="schema-field-head">
      <span className="schema-field-label">
        {field.label}
        {field.required && <i className="schema-required" aria-hidden="true"> *</i>}
      </span>
    </div>
  );
}

function OptionButton({ kind, option, selected, onClick }: {
  kind: SchemaField['kind'];
  option: SchemaOption;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`schema-option schema-option--${kind}${selected ? ' is-selected' : ''}`}
      aria-pressed={selected}
      onClick={onClick}
      title={option.desc || option.label}
    >
      {option.image && <img className="schema-option-image" src={option.image} alt={option.label} loading="lazy" />}
      {kind === 'swatches' && (
        <span
          className="schema-swatch-dot"
          aria-hidden="true"
          style={option.color ? { background: option.color } : undefined}
        />
      )}
      {option.badge && <span className="schema-option-badge">{option.badge}</span>}
      <span className="schema-option-body">
        <span className="schema-option-name">{option.label}</span>
        {option.desc && <span className="schema-option-desc">{option.desc}</span>}
      </span>
    </button>
  );
}

function SchemaTextarea({
  field, value, disabled, hasImages, onChange, values,
}: {
  values: SchemaValues;
  field: SchemaField;
  value: string;
  disabled: boolean;
  hasImages: boolean;
  onChange: (value: string) => void;
}) {
  const [enlarged, setEnlarged] = useState(false);
  const printDesign = field.id === 'printdesign-f0';
  const needsUpload = field.aiWriteNeedsUpload !== false;
  const aiDisabled = disabled || !field.aiWrite || (needsUpload && !hasImages);
  const maxLength = field.maxLength ?? 500;

  return (
    <div className="schema-textarea-field">
      <Textarea
        className="schema-textarea"
        value={value}
        placeholder={field.placeholder}
        maxLength={maxLength}
        disabled={disabled}
        aria-label={field.label}
        onChange={(event) => onChange(event.target.value)}
      />
      <div className="schema-textarea-foot">
        <div className="schema-textarea-actions">
          {printDesign && <PrintDesignWriter values={values} onChange={onChange} maxLength={maxLength} />}
          {field.aiWrite && (
            <button
              type="button"
              className="schema-text-action schema-text-action--ai"
              disabled={aiDisabled}
              title={needsUpload && !hasImages ? '请先上传图片，再使用 AI 帮写' : '按当前配置本地填入一段示例文案'}
              onClick={() => onChange(field.aiWrite ?? '')}
            >
              <Sparkles aria-hidden="true" />
              AI 帮写
            </button>
          )}
          {field.aiWrite && needsUpload && !hasImages && (
            <span className="schema-ai-tip">请先上传图片</span>
          )}
        </div>
        <div className="schema-textarea-actions">
          {field.restoreDefault && (
            <button
              type="button"
              className="schema-text-action"
              disabled={disabled || value === String(field.defaultValue ?? '')}
              onClick={() => onChange(String(field.defaultValue ?? ''))}
            >
              恢复默认
            </button>
          )}
          <button
            type="button"
            className="schema-text-action"
            disabled={disabled}
            onClick={() => setEnlarged(true)}
          >
            <Maximize2 aria-hidden="true" />
            放大编辑
          </button>
          {!printDesign && (
            <button type="button" className="schema-text-action" disabled={disabled || value.length === 0} onClick={() => onChange('')}>
              清空
            </button>
          )}
        </div>
      </div>
      <span className="schema-counter">{value.length}/{maxLength}</span>

      <Dialog open={enlarged} onOpenChange={setEnlarged}>
        <DialogContent className="schema-zoom-dialog">
          <DialogHeader>
            <DialogTitle>{field.label}</DialogTitle>
            <DialogDescription className={printDesign ? 'sr-only' : undefined}>在本地放大编辑当前文本，不调用模型、不建单。</DialogDescription>
          </DialogHeader>
          <Textarea
            className="schema-zoom-textarea"
            value={value}
            placeholder={field.placeholder}
            maxLength={maxLength}
            aria-label={`${field.label}放大编辑`}
            onChange={(event) => onChange(event.target.value)}
          />
          <div className="schema-zoom-foot">
            <span className="schema-counter">{value.length}/{maxLength}</span>
            <div className="schema-textarea-actions">
              <Button variant="outline" size="sm" disabled={value.length === 0} onClick={() => onChange('')}>清空</Button>
              <Button size="sm" onClick={() => setEnlarged(false)}>完成</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function SchemaFieldControl({
  tool, field, value, values, error, maskImageUrl, hasImages, hideLabel, onChange,
}: Props) {
  const [colorOpen, setColorOpen] = useState(false);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [colorGroup, setColorGroup] = useState('全部');
  const options = filterFieldOptions(tool, field, values);
  const disabled = isFieldDisabled(tool, field, values);
  const selectedCount = Array.isArray(value) ? value.length : value ? 1 : 0;
  const angleSet = field.id === 'changepose-f1' ? options.slice(1).map((item) => item.label) : [];
  const allAngles = angleSet.length > 0 && Array.isArray(value) && angleSet.every((angle) => value.includes(angle));
  const toggleOption = (option: SchemaOption) => {
    if (disabled) return;
    if (field.multiple) {
      if (angleSet.length && option.label === '正侧背一套') {
        onChange(allAngles ? [] : angleSet);
        return;
      }
      const current = Array.isArray(value) ? value : [];
      if (current.includes(option.label)) {
        onChange(current.filter((item) => item !== option.label));
      } else {
        if (field.maxSelect && current.length >= field.maxSelect) return;
        onChange([...current, option.label]);
      }
      return;
    }
    if (value === option.label) onChange(field.allowDeselect ? '' : option.label);
    else onChange(option.label);
  };
  const selectedOption = field.multiple
    ? undefined
    : options.find((option) => option.label === value);

  const choices = field.choices ?? options.map((option) => option.label);
  const isOptionGroup = field.kind === 'pills' || field.kind === 'tabs' || field.kind === 'swatches'
    || field.kind === 'langs' || field.kind === 'cards' || field.kind === 'tiles';
  const isCardGroup = field.kind === 'cards' || field.kind === 'tiles';

  return (
    <div className={`schema-field schema-field--${field.kind}${error ? ' is-invalid' : ''}${disabled ? ' is-disabled' : ''}`} data-invalid={error ? 'true' : undefined} data-field={field.id}>
      {!hideLabel && field.kind !== 'mask' && field.kind !== 'switch' && <FieldHeader field={field} />}
      {(field.hintTemplate || field.hint) && (
        <p className="schema-hint">
          {(field.hintTemplate ?? field.hint ?? '').replaceAll('{value}', String(value ?? 0))}
        </p>
      )}

      {isOptionGroup && (
        <>
          {(field.multiple || field.countUnit) && (
            <div className="schema-multi-bar">
              <span className="schema-multi-count">已选 {selectedCount}{field.countUnit ?? ''}{field.maxSelect ? `/${field.maxSelect}` : ''}</span>
              {selectedCount > 0 && (
                <button type="button" className="schema-clear-btn" disabled={disabled} onClick={() => onChange(field.multiple ? [] : '')}>清空</button>
              )}
            </div>
          )}
          <div
            className={`schema-options schema-options--${field.kind}${field.multiple ? ' is-multi' : ''}${disabled ? ' is-disabled' : ''}`}
            role="group"
            aria-label={field.label}
          >
            {options.map((option, index) => {
              const choice = (
                <OptionButton
                  key={option.label}
                  kind={field.kind}
                  option={option}
                  selected={angleSet.length && option.label === '正侧背一套' ? allAngles : isSelected(value, option)}
                  onClick={() => toggleOption(option)}
                />
              );
              if (!option.image || (field.id !== 'seamlesspattern-f0' && tool.slug !== 'print-design')) return choice;
              return (
                <div key={option.label} className="relative min-w-0">
                  {choice}
                  <Button type="button" size="icon" variant="secondary" className="absolute top-1 right-1 size-6"
                    title="查看大图" aria-label={`查看大图：${option.label}`} onClick={() => setPreviewIndex(index)}>
                    <Eye aria-hidden="true" />
                  </Button>
                </div>
              );
            })}
            {previewIndex !== null && createPortal(
              <ImageLightbox
                ariaLabel={field.label + '预览'}
                items={options.map(({ label, image }) => ({
                  id: label, assetId: label, url: image!, alt: label, meta: [label],
                }))}
                index={previewIndex}
                onIndexChange={setPreviewIndex}
                onClose={() => setPreviewIndex(null)}
              />, document.body,
            )}
            {options.length === 0 && <p className="schema-hint">当前分类下暂无选项，切换分类查看其他模板。</p>}
          </div>
          {field.multiple && selectedCount > 0 && (
            <div className="schema-selected-chips" aria-label={`${field.label}已选`}>
              {(Array.isArray(value) ? value : []).map((label) => (
                <span key={label} className="schema-selected-chip">{label}</span>
              ))}
            </div>
          )}
          {!field.multiple && selectedOption?.desc && !isCardGroup && (
            <p className="schema-selected-desc">{selectedOption.desc}</p>
          )}
        </>
      )}

      {field.kind === 'ratio' && (
        <div className="schema-options schema-options--ratio" role="group" aria-label={field.label}>
          {options.map((option) => {
            const box = SCHEMA_RATIO_BOX[option.label];
            const selected = value === option.label;
            return (
              <button
                key={option.label}
                type="button"
                className={`schema-option schema-option--ratio${selected ? ' is-selected' : ''}`}
                aria-pressed={selected}
                disabled={disabled}
                onClick={() => onChange(option.label)}
              >
                {tool.slug === 'lookbook' && option.label === '自动比例' && <Maximize size={18} aria-hidden="true" />}
                {box && (
                  <span className="schema-ratio-icon" aria-hidden="true">
                    <span style={{ width: `${box[0]}px`, height: `${box[1]}px` }} />
                  </span>
                )}
                <span className="schema-option-name">{option.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {field.kind === 'select' && (
        <Select value={String(value ?? '')} onValueChange={(next) => onChange(next)} disabled={disabled}>
          <SelectTrigger className="schema-select" aria-label={field.label}>
            <SelectValue placeholder={`请选择${field.label}`} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {choices.map((choice) => (
                <SelectItem key={choice} value={choice}>{choice}</SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      )}

      {field.kind === 'switch' && (
        <div className="schema-switch-row">
          <span className="schema-switch-text">
            <span className="schema-switch-name">
              {field.label}
              {field.required && <i className="schema-required" aria-hidden="true"> *</i>}
            </span>
            {field.desc && <span className="schema-option-desc">{field.desc}</span>}
          </span>
          <Switch
            checked={value === true}
            disabled={disabled}
            onCheckedChange={(next) => onChange(next)}
            aria-label={field.label}
          />
        </div>
      )}

      {field.kind === 'text' && (
        <Input
          className="schema-input"
          value={String(value ?? '')}
          placeholder={field.placeholder}
          maxLength={field.maxLength}
          disabled={disabled}
          aria-label={field.label}
          onChange={(event) => onChange(event.target.value)}
        />
      )}

      {field.kind === 'textarea' && (
        <SchemaTextarea
          values={values}
          field={field}
          value={String(value ?? '')}
          disabled={disabled}
          hasImages={hasImages}
          onChange={(next) => onChange(next)}
        />
      )}

      {field.kind === 'number' && (
        field.id === 'patternextract-x50' ? (
          <div className="schema-tolerance">
            <input
              className="schema-tolerance-range"
              type="range"
              min={field.min}
              max={field.max}
              step={field.step ?? 1}
              value={value === undefined || value === '' ? String(field.defaultValue ?? field.min ?? 0) : String(value)}
              disabled={disabled}
              aria-label={field.label}
              onChange={(event) => onChange(Number(event.target.value))}
            />
            <output className="schema-tolerance-value">{Number(value ?? field.defaultValue ?? 0).toFixed(2)}</output>
          </div>
        ) : (
          <Input
            className="schema-input"
            type="number"
            inputMode="decimal"
            value={value === undefined || value === '' ? '' : String(value)}
            placeholder={field.placeholder}
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            disabled={disabled}
            aria-label={field.label}
            onChange={(event) => {
              const raw = event.target.value;
              onChange(raw === '' ? '' : Number(raw));
            }}
          />
        )
      )}

      {field.kind === 'stepper' && (
        <div className="schema-stepper">
          <div className="schema-stepper-controls">
            <button
              type="button"
              className="schema-step-btn"
              aria-label={`${field.label}减少`}
              disabled={disabled || Number(value ?? 0) <= (field.min ?? 0)}
              onClick={() => onChange(Math.max(field.min ?? 0, Number(value ?? 0) - 1))}
            >
              <Minus aria-hidden="true" />
            </button>
            <Input
              className="schema-step-input"
              type="number"
              min={field.min}
              max={field.max}
              value={String(value ?? 0)}
              disabled={disabled}
              aria-label={field.label}
              onChange={(event) => {
                const next = Number(event.target.value);
                if (!Number.isFinite(next)) return;
                onChange(Math.min(field.max ?? 30, Math.max(field.min ?? 0, Math.floor(next))));
              }}
            />
            <button
              type="button"
              className="schema-step-btn"
              aria-label={`${field.label}增加`}
              disabled={disabled || Number(value ?? 0) >= (field.max ?? 30)}
              onClick={() => onChange(Math.min(field.max ?? 30, Number(value ?? 0) + 1))}
            >
              <Plus aria-hidden="true" />
            </button>
          </div>
          {field.quick && field.quick.length > 0 && (
            <div className="schema-step-quick">
              {field.quick.map((quick) => (
                <button
                  key={quick}
                  type="button"
                  className={`schema-quick-btn${Number(value ?? 0) === quick ? ' is-selected' : ''}`}
                  disabled={disabled}
                  onClick={() => onChange(quick)}
                >
                  {quick}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {field.kind === 'mask' && (
        <div className="schema-mask">
          {!hideLabel && <FieldHeader field={field} />}
          <AnnotationCanvas
            imageUrl={maskImageUrl}
            regionLabel={field.label.includes('印花') ? '印花' : '文字'}
            mode={field.label.startsWith('框选') ? 'text-region' : 'mask'}
            onMarksChange={(count) => { if (Number(value) !== count) onChange(count); }}
          />
        </div>
      )}

      {field.kind === 'color' && (
        <div className="schema-color-field">
          <div className="schema-color-row">
            <Input
              type="color"
              className="schema-color-input"
              value={/^#[0-9a-f]{6}$/i.test(String(value ?? '')) ? String(value) : '#c0392b'}
              disabled={disabled}
              aria-label={field.label}
              onChange={(event) => onChange(event.target.value)}
            />
            <Input
              className="schema-input"
              value={String(value ?? '')}
              placeholder={field.placeholder ?? '替换颜色'}
              disabled={disabled}
              aria-label={`${field.label}色值`}
              onChange={(event) => onChange(event.target.value)}
            />
          </div>
          <div className="schema-color-presets">
            {COLOR_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`schema-color-preset${String(value) === preset ? ' is-selected' : ''}`}
                style={{ background: preset }}
                aria-label={`选择颜色 ${preset}`}
                disabled={disabled}
                onClick={() => onChange(preset)}
              />
            ))}
          </div>
          <div className="schema-color-meta">
            <span>当前颜色：{findColorName(String(value ?? '')) || String(value ?? '自定义色')}</span>
            <Button variant="outline" size="sm" disabled={disabled} onClick={() => setColorOpen(true)}>
              从色库选择
            </Button>
          </div>

          <Dialog open={colorOpen} onOpenChange={setColorOpen}>
            <DialogContent className="schema-color-dialog">
              <DialogHeader>
                <DialogTitle>替换颜色</DialogTitle>
                <DialogDescription>目标站色库（16 组 / 156 色），选择后仅写入本地配置。</DialogDescription>
              </DialogHeader>
              <div className="schema-color-tabs" role="tablist" aria-label="颜色分组">
                {['全部', '自定义', ...COLOR_GROUPS.map((group) => group.name)].map((group) => (
                  <button
                    key={group}
                    type="button"
                    role="tab"
                    aria-selected={colorGroup === group}
                    className={`schema-color-tab${colorGroup === group ? ' is-selected' : ''}`}
                    onClick={() => setColorGroup(group)}
                  >
                    {group}
                  </button>
                ))}
              </div>
              {colorGroup === '自定义' ? (
                <div className="schema-color-custom">
                  <Input
                    type="color"
                    className="schema-color-input"
                    value={/^#[0-9a-f]{6}$/i.test(String(value ?? '')) ? String(value) : '#c0392b'}
                    aria-label="自定义颜色"
                    onChange={(event) => onChange(event.target.value)}
                  />
                  <Input
                    className="schema-input"
                    value={String(value ?? '')}
                    placeholder="输入色值，例如 #C0392B"
                    aria-label="自定义色值"
                    onChange={(event) => onChange(event.target.value)}
                  />
                </div>
              ) : (
                <div className="schema-color-swatches">
                  {(colorGroup === '全部' ? COLOR_GROUPS.flatMap((group) => group.colors) : COLOR_GROUPS.find((group) => group.name === colorGroup)?.colors ?? []).map((color) => (
                    <button
                      key={`${colorGroup}-${color.name}`}
                      type="button"
                      className={`schema-color-swatch${String(value).toLowerCase() === color.hex.toLowerCase() ? ' is-selected' : ''}`}
                      title={`${color.name} ${color.hex}`}
                      onClick={() => {
                        onChange(color.hex);
                        setColorOpen(false);
                      }}
                    >
                      <span style={{ background: color.hex }} aria-hidden="true" />
                      <em>{color.name}</em>
                    </button>
                  ))}
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>
      )}

      {disabled && <p className="schema-hint">当前选项下此设置由上方条件自动决定。</p>}
      {error && <p className="schema-error" role="alert">{error}</p>}
    </div>
  );
}
