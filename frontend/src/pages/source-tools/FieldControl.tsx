import {
  Field, FieldContent, FieldDescription, FieldError, FieldLabel, Input,
  Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue,
  Switch, TextInput, ToggleGroup, ToggleGroupItem,
} from '~/ui';
import type { SourceField, SourceValue } from './types';

export function FieldControl({ field, value, onChange, error }: {
  field: SourceField;
  value: SourceValue;
  onChange: (value: SourceValue) => void;
  error?: string;
}) {
  const id = `source-${field.id}`;
  const invalid = Boolean(error);
  const descriptionId = `${id}-description`;
  const options = field.options ?? [];
  const description = field.description ? <FieldDescription id={descriptionId}>{field.description}</FieldDescription> : null;

  return (
    <Field data-source-field={field.id} data-invalid={invalid || undefined} orientation={field.kind === 'toggle' ? 'horizontal' : 'vertical'}>
      {field.kind === 'toggle' ? <>
        <FieldContent><FieldLabel htmlFor={id}>{field.label}</FieldLabel>{description}</FieldContent>
        <Switch id={id} checked={Boolean(value)} onCheckedChange={onChange} aria-invalid={invalid} />
      </> : <>
        <FieldLabel htmlFor={id}>{field.label}{field.required ? ' *' : ''}</FieldLabel>
        {(field.kind === 'select' || field.kind === 'color') && (field.display === 'tiles' ? <ToggleGroup
          id={id} type="single" variant="outline" spacing={1}
          className="source-tool-tiles" aria-label={field.label} aria-invalid={invalid}
          aria-describedby={field.description ? descriptionId : undefined}
          value={String(value)}
          onValueChange={(next) => { if (next) onChange(next); }}
        >{options.map((option) => <ToggleGroupItem key={option.value} value={option.value}>{option.label}</ToggleGroupItem>)}</ToggleGroup> : <Select value={String(value)} onValueChange={onChange}>
          <SelectTrigger id={id} aria-invalid={invalid} aria-describedby={field.description ? descriptionId : undefined} className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent><SelectGroup>{options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectGroup></SelectContent>
        </Select>)}
        {field.kind === 'multi' && <ToggleGroup
          id={id} type="multiple" variant="outline" spacing={1}
          className="flex-wrap justify-start" aria-label={field.label} aria-invalid={invalid}
          value={Array.isArray(value) ? value : []}
          onValueChange={onChange}
        >{options.map((option) => <ToggleGroupItem key={option.value} value={option.value} aria-label={option.label}>{option.label}</ToggleGroupItem>)}</ToggleGroup>}
        {field.kind === 'text' && <TextInput
          id={id}
          value={String(value)}
          rows={3}
          maxLength={field.maxLength}
          showCount={field.maxLength !== undefined}
          placeholder={field.hint}
          aria-invalid={invalid}
          aria-describedby={field.description ? descriptionId : undefined}
          onValueChange={onChange}
        />}
        {field.kind === 'number' && <Input
          id={id} type="number" value={value === '' ? '' : Number(value)} min={field.min} max={field.max} step={field.step ?? 1}
          aria-invalid={invalid} onChange={(event) => onChange(event.target.value === '' ? '' : Number(event.target.value))}
        />}
        {description}
      </>}
      {error && <FieldError>{error}</FieldError>}
    </Field>
  );
}
