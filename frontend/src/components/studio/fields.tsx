import { useId, useRef, useState } from 'react';
import { X } from 'lucide-react';

import { ExpandTextModal } from '../ExpandTextModal';
import {
  CharacterCountTextarea,
  Checkbox,
  Input,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
  TextAction,
  cn,
} from '../../ui';
import {
  PHOTO_PRESERVE_HELP,
  PHOTO_PRESERVE_LABEL,
  STUDIO_COUNT_OPTIONS,
  STUDIO_MEMBER_UNIT_CREDITS,
  STUDIO_MODEL_OPTIONS,
  STUDIO_PENDING_NOTICE,
  STUDIO_PHOTO_CONTROL_GROUPS,
  STUDIO_RATIO_OPTIONS,
  STUDIO_RESOLUTION_OPTIONS,
  STUDIO_UPLOAD_HINT,
  STUDIO_UNIT_CREDITS,
} from './constants';
import type {
  StudioField,
  StudioImage,
  StudioOption,
  StudioValue,
} from './types';

function asImages(value: StudioValue | undefined): StudioImage[] {
  return Array.isArray(value) ? (value as StudioImage[]) : [];
}

function asString(value: StudioValue | undefined): string {
  return typeof value === 'string' ? value : '';
}

function asStrings(value: StudioValue | undefined): string[] {
  return Array.isArray(value) ? (value as string[]) : [];
}

function asRecord(value: StudioValue | undefined): Record<string, string> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, string>)
    : {};
}

export interface StudioFieldProps {
  field: StudioField;
  value: StudioValue | undefined;
  onChange: (value: StudioValue) => void;
  addFiles: (name: string, files: File[], max: number) => string[];
  removeImage: (name: string, id: string) => void;
}

function FieldHead({
  label,
  required,
  help,
}: {
  label: string;
  required?: boolean;
  help?: string;
}) {
  return (
    <div className="grid gap-1">
      <strong className="text-sm leading-[13px] font-bold text-foreground">
        {required && (
          <i aria-hidden className="mr-[3px] not-italic font-bold text-danger-text">
            *
          </i>
        )}
        {label}
      </strong>
      {help ? <span className="text-xs leading-5 text-[color:var(--text-desc)]">{help}</span> : null}
    </div>
  );
}

export function PillGroup({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: StudioOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border px-3 text-xs transition-colors',
              selected
                ? 'border-brand bg-brand-bg font-semibold text-brand'
                : 'border-[var(--border-soft)] bg-card text-[var(--alp-text-7)] hover:border-brand hover:text-brand',
            )}
          >
            {option.label}
            {option.badge ? (
              <span className="rounded-full bg-[var(--surface-4)] px-1.5 py-0.5 text-[10px] text-[color:var(--text-desc)]">
                {option.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function MultiPillGroup({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: StudioOption[];
  value: string[];
  onChange: (value: string[]) => void;
  ariaLabel: string;
}) {
  const toggle = (next: string) => {
    onChange(value.includes(next) ? value.filter((item) => item !== next) : [...value, next]);
  };
  return (
    <div role="group" aria-label={ariaLabel} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = value.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(option.value)}
            className={cn(
              'inline-flex h-8 cursor-pointer items-center rounded-full border px-3 text-xs transition-colors',
              selected
                ? 'border-brand bg-brand-bg font-semibold text-brand'
                : 'border-[var(--border-soft)] bg-card text-[var(--alp-text-7)] hover:border-brand hover:text-brand',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function RatioGrid({
  value,
  onChange,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {STUDIO_RATIO_OPTIONS.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex h-12 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border text-xs transition-colors',
              selected
                ? 'border-brand bg-brand-bg font-semibold text-brand'
                : 'border-[var(--border-soft)] bg-card text-[var(--alp-text-7)] hover:border-brand hover:text-brand',
            )}
          >
            <span>{option.label}</span>
            <span aria-hidden className="h-2 w-4 rounded-sm border border-current opacity-60" />
          </button>
        );
      })}
    </div>
  );
}

function UploadField({
  field,
  value,
  onChange,
  addFiles,
  removeImage,
}: StudioFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<string[]>([]);
  if (field.kind !== 'upload') return null;
  const images = asImages(value);
  const full = images.length >= field.max;

  const pick = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const next = addFiles(field.name, Array.from(files), field.max);
    setErrors(next);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-2">
        <FieldHead label={field.label} required={field.required} />
        <div className="flex items-center gap-2.5">
          <TextAction
            aria-disabled
            title={STUDIO_PENDING_NOTICE}
            className="cursor-not-allowed opacity-50"
            onClick={() => setErrors([STUDIO_PENDING_NOTICE])}
          >
            从素材库导入
          </TextAction>
          <TextAction
            aria-disabled
            title={STUDIO_PENDING_NOTICE}
            className="cursor-not-allowed opacity-50"
            onClick={() => setErrors([STUDIO_PENDING_NOTICE])}
          >
            手机上传
          </TextAction>
          <span className="text-sm text-foreground tabular-nums">
            {images.length}/{field.max}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {images.map((image) => (
          <div
            key={image.id}
            className="relative aspect-square overflow-hidden rounded-lg border border-[var(--border-soft)] bg-[var(--surface-4)]"
          >
            <img src={image.url} alt={image.name} className="size-full object-cover" />
            <button
              type="button"
              aria-label={'移除 ' + image.name}
              onClick={() => removeImage(field.name, image.id)}
              className="absolute top-1 right-1 grid size-5 cursor-pointer place-items-center rounded-full bg-black/55 text-white"
            >
              <X size={12} />
            </button>
          </div>
        ))}
        {full ? null : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="grid aspect-square cursor-pointer place-content-center gap-1 rounded-lg border border-dashed border-[var(--border-soft)] bg-[var(--surface-4)] px-2 text-center text-xs text-[var(--alp-text-7)] hover:border-brand hover:text-brand"
          >
            <span className="font-semibold">+ 本地上传</span>
            <span className="text-[10px] text-[color:var(--text-desc)]">{field.hint ?? STUDIO_UPLOAD_HINT}</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => pick(event.target.files)}
      />
      {errors.length > 0 ? (
        <ul role="status" className="m-0 grid gap-1 p-0 text-xs text-danger-text">
          {errors.map((error) => (
            <li key={error} className="list-none">
              {error}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function TextField({ field, value, onChange }: StudioFieldProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const text = asString(value);
  if (field.kind !== 'text') return null;
  return (
    <div className="grid gap-2">
      <FieldHead label={field.label} required={field.required} help={field.help} />
      <CharacterCountTextarea
        id={id}
        aria-label={field.label}
        value={text}
        maxLength={field.maxLength}
        rows={field.rows ?? 4}
        placeholder={field.placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      <div className="flex items-center justify-end gap-2.5">
        <TextAction onClick={() => setOpen(true)}>放大编辑</TextAction>
        <TextAction onClick={() => onChange('')}>清空</TextAction>
      </div>
      <ExpandTextModal
        open={open}
        title={field.label}
        value={text}
        maxLength={field.maxLength}
        placeholder={field.placeholder ?? ''}
        onChange={onChange}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}

function PhotoControlsField({ field, value, onChange }: StudioFieldProps) {
  if (field.kind !== 'photo-controls') return null;
  const record = asRecord(value);
  const update = (name: string, next: string) =>
    onChange({ ...record, [name]: next } as StudioValue);
  const preserve = record[field.preserveName] === 'true';

  return (
    <div className="grid gap-4">
      <FieldHead
        label={field.label ?? '专业摄影控制'}
        help="机位 / 景别 / 布光 / 镜头 / 景深 / 背景，默认沿用主图"
      />
      {STUDIO_PHOTO_CONTROL_GROUPS.map((group) => (
        <div key={group.name} className="grid gap-1.5">
          <span className="text-xs font-medium text-foreground">{group.label}</span>
          <PillGroup
            options={group.options}
            value={record[group.name] ?? ''}
            ariaLabel={group.label}
            onChange={(next) => update(group.name, next)}
          />
        </div>
      ))}
      <label className="flex items-start gap-2 text-xs text-foreground">
        <Checkbox
          checked={preserve}
          onCheckedChange={(checked) => update(field.preserveName, checked === true ? 'true' : 'false')}
          aria-label={PHOTO_PRESERVE_LABEL}
        />
        <span className="grid gap-0.5">
          <span className="font-medium">{PHOTO_PRESERVE_LABEL}</span>
          <span className="text-[color:var(--text-desc)]">{PHOTO_PRESERVE_HELP}</span>
        </span>
      </label>
    </div>
  );
}

function NumbersField({ field, value, onChange }: StudioFieldProps) {
  if (field.kind !== 'numbers') return null;
  const record = asRecord(value);
  return (
    <div className="grid gap-2">
      <FieldHead label={field.label} help={field.help} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {field.items.map((item) => (
          <label key={item.name} className="grid gap-1 text-xs text-[var(--alp-text-7)]">
            <span>{item.label}</span>
            <span className="flex items-center gap-1">
              <Input
                value={record[item.name] ?? ''}
                inputMode="numeric"
                maxLength={5}
                aria-label={item.label}
                onChange={(event) =>
                  onChange({ ...record, [item.name]: event.target.value } as StudioValue)
                }
              />
              {item.unit ? <span className="shrink-0">{item.unit}</span> : null}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

function SwatchField({ field, value, onChange }: StudioFieldProps) {
  if (field.kind !== 'swatch') return null;
  const selected = asString(value);
  return (
    <div className="grid gap-2">
      <FieldHead label={field.label} required={field.required} help={field.help} />
      <div role="group" aria-label={field.label} className="flex flex-wrap gap-2">
        {field.options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected === option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex cursor-pointer items-center gap-1.5 rounded-full border py-1 pr-3 pl-1 text-xs',
              selected === option.value
                ? 'border-brand font-semibold text-brand'
                : 'border-[var(--border-soft)] text-[var(--alp-text-7)]',
            )}
          >
            <span
              aria-hidden
              className="size-5 rounded-full border border-black/10"
              style={{ backgroundColor: option.hex }}
            />
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function OutputField({ field, value, onChange }: StudioFieldProps) {
  if (field.kind !== 'output') return null;
  const record = asRecord(value);
  const unit = field.unitCredits ?? STUDIO_UNIT_CREDITS;
  const update = (name: string, next: string) =>
    onChange({ ...record, [name]: next } as StudioValue);

  return (
    <div className="grid gap-2">
      <FieldHead label="出图参数" help="积分按所选模型和实际参数报价，以服务器报价与结算为准。" />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <label className="grid gap-1 text-xs text-[var(--alp-text-7)]">
          <span>生成张数</span>
          <Select
            value={record[field.countName] ?? ''}
            onValueChange={(next) => update(field.countName, next)}
          >
            <SelectTrigger aria-label="生成张数">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {STUDIO_COUNT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </label>
        <label className="grid gap-1 text-xs text-[var(--alp-text-7)]">
          <span>出图模型</span>
          <Select
            value={record[field.modelName] ?? ''}
            onValueChange={(next) => update(field.modelName, next)}
          >
            <SelectTrigger aria-label="出图模型">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {STUDIO_MODEL_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </label>
        <label className="grid gap-1 text-xs text-[var(--alp-text-7)]">
          <span>分辨率</span>
          <Select
            value={record[field.resolutionName] ?? ''}
            onValueChange={(next) => update(field.resolutionName, next)}
          >
            <SelectTrigger aria-label="分辨率">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {STUDIO_RESOLUTION_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </label>
      </div>
      <p className="m-0 text-xs text-[color:var(--text-desc)]">
        单价 {unit} 积分/张 · 会员 {STUDIO_MEMBER_UNIT_CREDITS} 积分/张
      </p>
    </div>
  );
}

export function StudioFieldView(props: StudioFieldProps) {
  const { field } = props;
  switch (field.kind) {
    case 'upload':
      return <UploadField {...props} />;
    case 'pills':
      return (
        <div className="grid gap-2">
          <FieldHead label={field.label} required={field.required} help={field.help} />
          <PillGroup
            options={field.options}
            value={asString(props.value)}
            ariaLabel={field.label}
            onChange={props.onChange}
          />
        </div>
      );
    case 'multi-pills':
      return (
        <div className="grid gap-2">
          <FieldHead label={field.label} required={field.required} help={field.help} />
          <MultiPillGroup
            options={field.options}
            value={asStrings(props.value)}
            ariaLabel={field.label}
            onChange={props.onChange}
          />
        </div>
      );
    case 'text':
      return <TextField {...props} />;
    case 'ratio':
      return (
        <div className="grid gap-2">
          <FieldHead label={field.label ?? '生成比例'} required={field.required} />
          <RatioGrid
            value={asString(props.value)}
            ariaLabel={field.label ?? '生成比例'}
            onChange={props.onChange}
          />
        </div>
      );
    case 'photo-controls':
      return <PhotoControlsField {...props} />;
    case 'numbers':
      return <NumbersField {...props} />;
    case 'swatch':
      return <SwatchField {...props} />;
    case 'output':
      return <OutputField {...props} />;
    default:
      return null;
  }
}
