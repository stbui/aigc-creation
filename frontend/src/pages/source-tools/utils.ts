import type {
  SourceCondition, SourceErrors, SourceField, SourceImages, SourceToolConfig, SourceValues,
} from './types';

export function createDefaultValues(config: SourceToolConfig): SourceValues {
  return Object.fromEntries(config.groups.flatMap((group) => group.fields).map((field) => {
    const value = field.defaultValue ?? defaultFor(field);
    return [field.id, Array.isArray(value) ? [...value] : value];
  }));
}

function defaultFor(field: SourceField) {
  switch (field.kind) {
    case 'multi': return [];
    case 'toggle': return false;
    case 'number': return field.min ?? 0;
    default: return '';
  }
}

export function isSourceVisible(condition: SourceCondition | undefined, values: SourceValues) {
  if (!condition) return true;
  const value = values[condition.field];
  return Array.isArray(value) ? value.includes(condition.value) : String(value) === condition.value;
}

export function validateSourceTool(config: SourceToolConfig, images: SourceImages, values: SourceValues): SourceErrors {
  const errors: SourceErrors = {};
  for (const slot of config.uploads) {
    if (!isSourceVisible(slot.visibleWhen, values)) continue;
    const count = images[slot.id]?.length ?? 0;
    if (slot.required && count < (slot.min ?? 1)) {
      errors[`upload-${slot.id}`] = slot.min && slot.min > 1 ? `请至少添加 ${slot.min} 张${slot.label}` : `请先添加${slot.label}`;
    }
  }
  for (const field of config.groups.flatMap((group) => group.fields)) {
    if (!isSourceVisible(field.visibleWhen, values)) continue;
    const value = values[field.id];
    const empty = Array.isArray(value) ? value.length === 0 : value === undefined || value === false || String(value).trim() === '';
    if (field.required && empty) errors[field.id] = `请填写${field.label}`;
    if (field.kind === 'number' && (typeof value !== 'number' || !Number.isFinite(value)
      || (field.min !== undefined && value < field.min) || (field.max !== undefined && value > field.max))) {
      errors[field.id] = `${field.label}需在 ${field.min ?? '不限'} 至 ${field.max ?? '不限'} 之间`;
    }
    if (field.kind === 'multi' && Array.isArray(value) && field.max !== undefined && value.length > field.max) {
      errors[field.id] = `${field.label}最多选择 ${field.max} 项`;
    }
    if (field.maxLength && typeof value === 'string' && value.length > field.maxLength) {
      errors[field.id] = `${field.label}最多 ${field.maxLength} 字`;
    }
  }
  if (config.portraitThemePicker && (!Array.isArray(values.theme) || values.theme.length === 0)) {
    errors.theme = '请至少选择一套写真主题';
  }
  return errors;
}

export function portraitOutputCount(config: SourceToolConfig, values: SourceValues): number | null {
  if (!config.portraitThemePicker) return null;
  return Array.isArray(values.theme) ? values.theme.length : 0;
}

export function sourceOutputCount(config: SourceToolConfig, images: SourceImages, values: SourceValues): number | null {
  const count = (id: string) => Array.isArray(values[id]) ? values[id].length : 0;
  if (config.slug === 'smart-layout') return count('layouts');
  if (config.slug === 'image-translate-pro') return (images.source?.length ?? 0) * count('languages');
  if (config.slug === 'white-bg-pro') return images.source?.length ?? 0;
  return null;
}
