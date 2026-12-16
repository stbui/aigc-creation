import type { LucideIcon } from 'lucide-react';

export type SourceToolGroup = 'model' | 'pod' | 'image';
export type SourceFieldKind = 'select' | 'multi' | 'text' | 'number' | 'toggle' | 'color';
export type SourceValue = string | number | boolean | string[];
export type SourceValues = Record<string, SourceValue>;

export interface SourceCondition {
  field: string;
  value: string;
}

export interface SourceOption {
  value: string;
  label: string;
}

export interface SourceUploadSlot {
  id: string;
  label: string;
  description?: string;
  required?: boolean;
  min?: number;
  max?: number;
  accept?: string;
  visibleWhen?: SourceCondition;
}

export interface SourceField {
  id: string;
  label: string;
  kind: SourceFieldKind;
  display?: 'select' | 'tiles';
  description?: string;
  hint?: string;
  maxLength?: number;
  required?: boolean;
  defaultValue?: SourceValue;
  options?: SourceOption[];
  min?: number;
  max?: number;
  step?: number;
  visibleWhen?: SourceCondition;
}

export interface SourceFieldGroup {
  id: string;
  label: string;
  description?: string;
  fields: SourceField[];
}

export interface SourceToolConfig {
  slug: string;
  name: string;
  group: SourceToolGroup;
  icon: LucideIcon;
  summary: string;
  heroLabel: string;
  uploads: SourceUploadSlot[];
  groups: SourceFieldGroup[];
  steps: string[];
  actionLabel?: string;
  editor?: 'mask' | 'text-region';
  portraitThemePicker?: boolean;
}

export interface SourceImage {
  id: string;
  name: string;
  url: string;
}

export type SourceImages = Record<string, SourceImage[]>;
export type SourceErrors = Record<string, string>;
export type SourceToolFields = Pick<SourceToolConfig, 'uploads' | 'groups' | 'portraitThemePicker'>;
