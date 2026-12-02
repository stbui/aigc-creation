import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { CheckboxField, SwitchField } from './choice-fields';
import {
  FormField,
  NumberField,
  SelectField,
  TextAreaField,
  TextField,
  type SelectFieldOption,
} from './forms';

/**
 * react-hook-form 受控字段封装（后台页面唯一取件入口）。
 *
 * 后台页面只描述「名称 + 标签 + 控件参数」，不重复写 `Controller` 与
 * `FormField` 的 aria / 错误接线。校验由 `useZodForm` 的 resolver 提供，
 * 错误文案经 `fieldState.error.message` 落到 `FormField` 的错误行。
 *
 * 仅覆盖后台已有的受控控件（文本 / 多行文本 / 数字 / 下拉 / 开关）；
 * 结构复杂的编辑器（配图、价目档、标签）仍各自用 `Controller` 组合。
 */

interface BaseFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: React.ReactNode;
  hint?: React.ReactNode;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export function ControlledTextField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  required = false,
  disabled = false,
  className,
  ariaLabel,
  placeholder,
  maxLength,
  showCount = false,
  inputMode,
  type = 'text',
}: BaseFieldProps<T> & {
  ariaLabel: string;
  placeholder?: string;
  maxLength?: number;
  showCount?: boolean;
  inputMode?: 'text' | 'numeric' | 'decimal';
  type?: 'text' | 'email' | 'date' | 'datetime-local' | 'password';
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormField
          label={label}
          required={required}
          hint={hint}
          error={fieldState.error?.message}
          className={className}
        >
          <TextField
            ariaLabel={ariaLabel}
            value={String(field.value ?? '')}
            onChange={field.onChange}
            disabled={disabled}
            placeholder={placeholder}
            maxLength={maxLength}
            showCount={showCount}
            inputMode={inputMode}
            type={type}
          />
        </FormField>
      )}
    />
  );
}

export function ControlledTextAreaField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  required = false,
  disabled = false,
  className,
  ariaLabel,
  placeholder,
  maxLength,
  showCount = false,
  rows = 3,
}: BaseFieldProps<T> & {
  ariaLabel: string;
  placeholder?: string;
  maxLength?: number;
  showCount?: boolean;
  rows?: number;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormField
          label={label}
          required={required}
          hint={hint}
          error={fieldState.error?.message}
          className={className}
        >
          <TextAreaField
            ariaLabel={ariaLabel}
            value={String(field.value ?? '')}
            onChange={field.onChange}
            disabled={disabled}
            placeholder={placeholder}
            maxLength={maxLength}
            showCount={showCount}
            rows={rows}
          />
        </FormField>
      )}
    />
  );
}

export function ControlledNumberField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  required = false,
  disabled = false,
  className,
  ariaLabel,
  min,
  max,
  step,
}: BaseFieldProps<T> & {
  ariaLabel: string;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormField
          label={label}
          required={required}
          hint={hint}
          error={fieldState.error?.message}
          className={className}
        >
          <NumberField
            ariaLabel={ariaLabel}
            value={typeof field.value === 'number' ? field.value : undefined}
            onChange={field.onChange}
            disabled={disabled}
            min={min}
            max={max}
            step={step}
          />
        </FormField>
      )}
    />
  );
}

export function ControlledSelectField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  required = false,
  disabled = false,
  className,
  ariaLabel,
  options,
  placeholder,
  allowClear = false,
  clearLabel,
  emptyValue = '',
  onValueChange,
}: BaseFieldProps<T> & {
  ariaLabel: string;
  options: SelectFieldOption[];
  placeholder?: string;
  allowClear?: boolean;
  clearLabel?: string;
  /** 清空时写回的值；默认空串 */
  emptyValue?: unknown;
  /** 选中值的联动（如切换类型后清空面额）；收到新值与写值函数 */
  onValueChange?: (next: string, onChange: (value: unknown) => void) => void;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormField
          label={label}
          required={required}
          hint={hint}
          error={fieldState.error?.message}
          className={className}
        >
          <SelectField
            ariaLabel={ariaLabel}
            value={field.value == null || field.value === '' ? undefined : String(field.value)}
            onChange={(value) => {
              const next = value ?? emptyValue;
              if (onValueChange) onValueChange(String(next), field.onChange);
              else field.onChange(next);
            }}
            options={options}
            placeholder={placeholder}
            allowClear={allowClear}
            clearLabel={clearLabel}
            disabled={disabled}
          />
        </FormField>
      )}
    />
  );
}

/**
 * 数值字段，但表单值保持字符串。
 *
 * 后台草稿普遍以字符串承载金额 / 数量（避免每次按键做有损转换，换算集中在
 * 提交处）。此封装让 `NumberField` 的增减按钮与校验照旧可用，同时把值写回
 * 成字符串，调用方不必为「数字控件 + 字符串草稿」再写一遍 Controller。
 */
export function ControlledNumberAsStringField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  required = false,
  disabled = false,
  className,
  ariaLabel,
  min,
  max,
  step,
}: BaseFieldProps<T> & {
  ariaLabel: string;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const parsed = Number(field.value);
        return (
          <FormField
            label={label}
            required={required}
            hint={hint}
            error={fieldState.error?.message}
            className={className}
          >
            <NumberField
              ariaLabel={ariaLabel}
              value={field.value === '' || !Number.isFinite(parsed) ? undefined : parsed}
              onChange={(next) => field.onChange(next === undefined ? '' : String(next))}
              disabled={disabled}
              min={min}
              max={max}
              step={step}
            />
          </FormField>
        );
      }}
    />
  );
}

export function ControlledSwitchField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  required = false,
  disabled = false,
  className,
  ariaLabel,
}: BaseFieldProps<T> & { ariaLabel: string }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormField
          label={label}
          required={required}
          hint={hint}
          error={fieldState.error?.message}
          className={className}
        >
          <SwitchField
            ariaLabel={ariaLabel}
            checked={Boolean(field.value)}
            onChange={field.onChange}
            disabled={disabled}
          />
        </FormField>
      )}
    />
  );
}

export function ControlledCheckboxField<T extends FieldValues>({
  control,
  name,
  label,
  disabled = false,
  className,
  ariaLabel,
}: Omit<BaseFieldProps<T>, 'hint' | 'required'> & { ariaLabel: string }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <CheckboxField
          ariaLabel={ariaLabel}
          label={label}
          checked={Boolean(field.value)}
          onChange={field.onChange}
          disabled={disabled}
          className={className}
        />
      )}
    />
  );
}
