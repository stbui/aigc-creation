import type {
  SchemaCondition,
  SchemaErrors,
  SchemaField,
  SchemaImages,
  SchemaOption,
  SchemaSection,
  SchemaTool,
  SchemaUpload,
  SchemaValue,
  SchemaValues,
} from './schema-types';

export const SCHEMA_RATIO_BOX: Record<string, [number, number]> = {
  '1:1': [16, 16],
  '2:3': [12, 18],
  '3:2': [18, 12],
  '3:4': [12, 16],
  '4:3': [16, 12],
  '4:5': [12, 15],
  '5:4': [15, 12],
  '9:16': [10, 18],
  '16:9': [18, 10],
  '1:2': [10, 20],
  '2:1': [20, 10],
  '21:9': [21, 9],
};

export const OUTPUT_KEYS = {
  ratio: 'output.ratio',
  count: 'output.count',
  model: 'output.model',
  resolution: 'output.resolution',
} as const;

export const SCHEMA_POINTS: Record<string, Record<string, number>> = {
  '模型2.0': { '1K': 3, '2K': 4, '4K': 5 },
  '模型2.5': { '1K': 4, '2K': 5, '4K': 6 },
};

export function allSchemaFields(tool: SchemaTool): SchemaField[] {
  return tool.sections.flatMap((section) => section.fields);
}

function fieldKey(tool: SchemaTool, ref: string): SchemaField | undefined {
  return allSchemaFields(tool).find((field) => field.label === ref || field.id === ref);
}

export function conditionMatches(tool: SchemaTool, condition: SchemaCondition | undefined, values: SchemaValues): boolean {
  if (!condition) return true;
  const field = fieldKey(tool, condition.field);
  const value = field ? values[field.id] : values[condition.field];
  if (Array.isArray(value)) return value.some((item) => condition.values.includes(item));
  return condition.values.includes(String(value ?? ''));
}

export function uploadLimit(tool: SchemaTool, slot: SchemaUpload, values: SchemaValues) {
  return tool.slug === 'shoe-tryon' && slot.id === 'u1' && values['shoetryon-f0'] !== '多视角图' ? 1 : slot.max;
}

export function isUploadVisible(tool: SchemaTool, slot: SchemaUpload, values: SchemaValues): boolean {
  return conditionMatches(tool, slot.visibleWhen, values);
}

export function isSectionVisible(tool: SchemaTool, section: SchemaSection, values: SchemaValues): boolean {
  return conditionMatches(tool, section.visibleWhen, values);
}

export function isFieldVisible(tool: SchemaTool, field: SchemaField, values: SchemaValues): boolean {
  const seen = new Set<string>();
  let current: SchemaField | undefined = field;
  while (current) {
    if (seen.has(current.id)) return false;
    seen.add(current.id);
    const section = tool.sections.find((group) => group.fields.includes(current!));
    if (section && !isSectionVisible(tool, section, values)) return false;
    const condition: SchemaCondition | undefined = current.visibleWhen;
    if (!condition) return true;
    if (!conditionMatches(tool, condition, values)) return false;
    current = fieldKey(tool, condition.field);
  }
  return true;
}

export function isFieldDisabled(tool: SchemaTool, field: SchemaField, values: SchemaValues): boolean {
  return Boolean(field.disabledWhen && conditionMatches(tool, field.disabledWhen, values));
}

/** 兼容不传 tool 的独立字段（如输出配置）判断。 */
export function fieldHidden(tool: SchemaTool, field: SchemaField, values: SchemaValues): boolean {
  return !isFieldVisible(tool, field, values);
}

export function visibleFields(tool: SchemaTool, values: SchemaValues): SchemaField[] {
  return allSchemaFields(tool).filter((field) => isFieldVisible(tool, field, values));
}

export function filterFieldOptions(tool: SchemaTool, field: SchemaField, values: SchemaValues): SchemaOption[] {
  const options = field.options ?? [];
  if (field.cascade) {
    const controller = fieldKey(tool, field.cascade.control);
    const active = controller ? String(values[controller.id] ?? '') : '';
    const labels = active ? field.cascade.map[active] : undefined;
    return labels ? options.filter((option) => labels.includes(option.label)) : options;
  }
  if (!field.filterBy) return options;
  const controller = fieldKey(tool, field.filterBy);
  const active = controller ? String(values[controller.id] ?? '') : String(values[field.filterBy] ?? '');
  if (!active || active === '全部') return options;
  return options.filter((option) => !option.group || option.group === active);
}

function emptyValue(field: SchemaField): SchemaValue {
  if (field.defaultValue !== undefined) {
    return Array.isArray(field.defaultValue) ? [...field.defaultValue] : field.defaultValue;
  }
  if (field.multiple) return [];
  switch (field.kind) {
    case 'switch': return false;
    case 'number':
    case 'stepper': return field.min ?? 0;
    case 'mask': return 0;
    case 'color':
    case 'text':
    case 'textarea': return '';
    default: return '';
  }
}

/** 比例预设联动：按 target 的 a:b 比例回填宽高（base 默认 1000），返回新的 values 副本。 */
export function applyRatioPreset(tool: SchemaTool, values: SchemaValues, field: SchemaField, value: SchemaValue): SchemaValues {
  const next = { ...values, [field.id]: value };
  const preset = field.ratioPreset;
  if (!preset || typeof value !== 'string' || !/^\d+:\d+$/.test(value)) return next;
  const [w, h] = value.split(':').map(Number);
  if (!w || !h) return next;
  const widthField = allSchemaFields(tool).find((item) => item.label === preset.width);
  const heightField = allSchemaFields(tool).find((item) => item.label === preset.height);
  const base = preset.base ?? 1000;
  if (widthField) next[widthField.id] = base;
  if (heightField) next[heightField.id] = Math.round((base * h) / w);
  return next;
}

/** 级联控制字段变更后，清理已不在候选项中的下游值。 */
export function applyCascadeReset(tool: SchemaTool, values: SchemaValues, changed: SchemaField, value: SchemaValue): SchemaValues {
  const next = { ...values, [changed.id]: value };
  for (const field of allSchemaFields(tool)) {
    if (!field.cascade || field.cascade.control !== changed.label) continue;
    const labels = field.cascade.map[String(value ?? '')];
    if (!labels) continue;
    const current = next[field.id];
    if (field.id === 'scenematch-spot' && Array.isArray(current)) continue;
    if (Array.isArray(current)) next[field.id] = current.filter((item) => labels.includes(item));
    else if (typeof current === 'string' && current && !labels.includes(current)) next[field.id] = '';
  }
  return next;
}

export function createSchemaValues(tool: SchemaTool): SchemaValues {
  const values: SchemaValues = {};
  for (const field of allSchemaFields(tool)) values[field.id] = emptyValue(field);
  if (tool.outputs.ratio) values[OUTPUT_KEYS.ratio] = tool.outputs.ratio.defaultValue;
  if (tool.outputs.count) values[OUTPUT_KEYS.count] = tool.outputs.count.defaultValue;
  if (tool.outputs.model) values[OUTPUT_KEYS.model] = tool.outputs.model.defaultValue;
  if (tool.outputs.resolution) values[OUTPUT_KEYS.resolution] = tool.outputs.resolution.defaultValue;
  return values;
}

export function fieldIsEmpty(field: SchemaField, value: SchemaValue | undefined): boolean {
  if (field.kind === 'switch') return false;
  if (field.kind === 'mask') return !(Number(value) > 0);
  if (Array.isArray(value)) return value.length === 0;
  if (field.kind === 'number' || field.kind === 'stepper') {
    return value === undefined || value === null || value === '' || !Number.isFinite(Number(value));
  }
  return value === undefined || value === null || String(value).trim() === '';
}

function uploadActionLabel(label: string) {
  return label.startsWith('上传') ? label : `上传${label}`;
}

export function validateSchema(tool: SchemaTool, images: SchemaImages, values: SchemaValues): SchemaErrors {
  const errors: SchemaErrors = {};
  for (const slot of tool.uploads) {
    if (!isUploadVisible(tool, slot, values)) continue;
    const count = images[slot.id]?.length ?? 0;
    const min = slot.min ?? 1;
    if (slot.required && count < min) {
      if (tool.slug === 'lookbook' && slot.id === 'u1') {
        errors[`upload-${slot.id}`] = '请先上传商品图';
        continue;
      }
      errors[`upload-${slot.id}`] = min > 1 ? `请至少添加 ${min} 张${slot.label}` : tool.slug === 'real-tryon' && slot.picker === 'model' ? '请先选择模特图' : `请先${uploadActionLabel(slot.label)}`;
    }
  }
  for (const section of tool.sections) {
    if (!isSectionVisible(tool, section, values)) continue;
    for (const field of section.fields) {
      if (!isFieldVisible(tool, field, values) || isFieldDisabled(tool, field, values)) continue;
      const value = values[field.id];
      // 框选区域依赖已上传的图片；源站在空上传态只提示上传，不提前提示框选。
      if (field.kind === 'mask' && !Object.values(images).some((items) => items.length > 0)) continue;
      if (field.required && fieldIsEmpty(field, value)) {
        errors[field.id] = field.kind === 'mask'
          ? `请先标记${field.label}`
          : field.kind === 'text' || field.kind === 'textarea' || field.kind === 'number'
            ? `请填写${field.label}`
            : `请选择${field.label}`;
        continue;
      }
      if (Array.isArray(value) && field.maxSelect && value.length > field.maxSelect) {
        errors[field.id] = `${field.label}最多选择 ${field.maxSelect} 项`;
        continue;
      }
      if (field.kind === 'textarea' || field.kind === 'text') {
        if (field.maxLength && typeof value === 'string' && value.length > field.maxLength) {
          errors[field.id] = `${field.label}最多 ${field.maxLength} 字`;
        }
      }
      if (field.kind === 'number') {
        const numeric = Number(value);
        if (!fieldIsEmpty(field, value) && (!Number.isFinite(numeric)
          || (field.min !== undefined && numeric < field.min)
          || (field.max !== undefined && numeric > field.max))) {
          errors[field.id] = `${field.label}需在 ${field.min ?? '不限'} 至 ${field.max ?? '不限'} 之间`;
        }
      }
    }
    const oneOfIds = section.requireOneOf?.filter((id) => {
      const field = section.fields.find((item) => item.id === id);
      return field ? isFieldVisible(tool, field, values) && !isFieldDisabled(tool, field, values) : false;
    });
    if (oneOfIds?.length) {
      const filled = oneOfIds.some((id) => {
        const field = section.fields.find((item) => item.id === id);
        return field ? !fieldIsEmpty(field, values[id]) : false;
      });
      if (!filled) {
        const labels = oneOfIds
          .map((id) => section.fields.find((item) => item.id === id)?.label)
          .filter(Boolean)
          .join(' / ');
        errors[`section-${section.id}`] = `请至少填写一项：${labels}`;
      }
    }
  }
  if (tool.slug === 'style-transfer') {
    const description = fieldKey(tool, '画风描述');
    const reference = tool.uploads.find((slot) => slot.label === '画风参考图');
    if (description && reference && isFieldVisible(tool, description, values)
      && fieldIsEmpty(description, values[description.id]) && !images[reference.id]?.length) {
      errors[description.id] = '请上传画风参考图或填写画风描述';
    }
  }
  if (tool.requireOneOf) {
    const filled = tool.requireOneOf.labels.some((label) => {
      const field = allSchemaFields(tool).find((item) => item.label === label);
      return field ? !fieldIsEmpty(field, values[field.id]) : false;
    });
    if (!filled) errors['tool-require-one'] = tool.requireOneOf.message;
  }
  if (tool.slug === 'shoe-tryon') {
    if (!images.u1?.length) errors['upload-u1'] = '请先上传鞋子图';
    if (!images.u2?.length) errors['upload-u2'] = '请先选择模特参考图';
  }
  if (tool.slug === 'face-swap') {
    if (!images.u1?.length) errors['upload-u1'] = '请先上传原模特图';
    if (!images.u2?.length) errors['upload-u2'] = '请先选择目标人脸';
    if (values['faceswap-f0'] === '自定义描述' && !String(values['faceswap-f1'] ?? '').trim()) {
      errors['faceswap-f1'] = '请先填写自定义描述';
    }
    if (schemaTotalImages(tool, values, images) > 30) {
      errors[OUTPUT_KEYS.count] = '单次最多生成 30 张，请减少原图、人脸或生成张数';
    }
  }
  if (tool.slug === 'camera-lens' && schemaTotalImages(tool, values, images) > 30) {
    errors[OUTPUT_KEYS.count] = '单次最多生成 30 张，请减少原图或生成张数';
  }
  if (tool.slug === 'change-pose') {
    if (values['changepose-f3'] === '文字换姿' && !textPoseCount(values)) {
      errors['changepose-desc'] = '请先添加至少一组目标姿势';
    }
    if (schemaTotalImages(tool, values, images) > 30) {
      errors[OUTPUT_KEYS.count] = '单次最多生成 30 张，请减少模特图、姿势组数或每组张数';
    }
  }
  if (tool.slug === 'exclusive-shoot') {
    if (!images.u2?.length) errors['upload-u2'] = '请先选择专属模特';
    for (const field of [...tool.sections[2].fields, tool.sections[3].fields[0]]) {
      const mode = values[field.id];
      const textKey = field.id + '-text';
      const imageKey = field.id + '-image';
      if (mode === '文字描述' && !String(values[textKey] ?? '').trim()) errors[textKey] = '请填写' + field.label + '描述';
      if ((mode === '参考图取' || mode === '参考图匹配') && !images[imageKey]?.length) errors[imageKey] = '请上传' + field.label + '参考图';
      if (mode === '场景库' && !selectionCount(values['exclusive-scenes'])) errors[field.id] = '请选择场景';
    }
  }
  if (tool.slug === 'exclusive-shoot' && schemaTotalImages(tool, values, images) > 60) {
    errors[OUTPUT_KEYS.count] = '单次最多生成 60 张，请减少款数、机位、手势或每组张数';
  }
  if (tool.slug === 'body-adjust') {
    if (!selectionCount(values['bodyadjust-f0'])) errors['bodyadjust-f0'] = '请先选择整体身材';
    if (schemaTotalImages(tool, values, images) > 30) {
      errors[OUTPUT_KEYS.count] = '单次最多生成 30 张，请减少模特图数量、身材档数或每组张数';
    }
  }
  if (tool.slug === 'garment-recolor') {
    if (!selectionCount(values['garmentrecolor-f0'])) errors['garmentrecolor-f0'] = '请先添加替换颜色';
    if (schemaTotalImages(tool, values, images) > 30) {
      errors[OUTPUT_KEYS.count] = '单次最多生成 30 张，请减少模特图、颜色或生成张数';
    }
  }
  if (tool.slug === 'set-fission') {
    if (!selectionCount(values['setfission-f0'])) errors['setfission-f0'] = '请至少选择一个裂变方向';
    if (schemaTotalImages(tool, values, images) > 30) {
      errors[OUTPUT_KEYS.count] = '单次最多生成 30 张，请减少模特图、裂变方向或生成张数';
    }
  }
  if (tool.slug === 'scene-match') {
    if (values['scenematch-f0'] === '自行选择' && !selectionCount(values['scenematch-spot'])) {
      errors['scenematch-spot'] = '请至少选择一个细分点位';
    }
    if (schemaTotalImages(tool, values, images) > 30) {
      errors[OUTPUT_KEYS.count] = '单次最多生成 30 张，请减少款式图或生成张数';
    }
  }
  if (tool.slug === 'garment-set' && schemaTotalImages(tool, values, images) > 30) {
    errors[OUTPUT_KEYS.count] = '单次最多生成 30 张，请减少拍摄角度或生成张数';
  }
  if (tool.slug === 'scene-swap' && schemaTotalImages(tool, values, images) > 30) {
    errors[OUTPUT_KEYS.count] = '单次最多生成 30 张，请减少模特图、场景图或生成张数';
  }
  if (tool.slug === 'swap-model') {
    if (!images.u1?.length) errors['upload-u1'] = '请先上传原模特图';
    if (!images.u2?.length) errors['upload-u2'] = '请先选择目标模特';
    if (schemaTotalImages(tool, values, images) > 30) {
      errors[OUTPUT_KEYS.count] = '单次最多生成 30 张，请减少原模特图数量或每张张数';
    }
  }
  return errors;
}

/** 面向提交栏的缺步清单：上传 / 必填 / 至少一项，按页面顺序去重。 */
export function schemaMissingSteps(tool: SchemaTool, images: SchemaImages, values: SchemaValues): string[] {
  const errors = validateSchema(tool, images, values);
  return [...new Set(Object.values(errors))];
}

export function firstErrorField(errors: SchemaErrors): string | undefined {
  return Object.keys(errors)[0];
}

export function schemaPointsPerImage(values: SchemaValues, tool?: SchemaTool): number {
  if (tool?.slug === 'shoe-tryon') return values[OUTPUT_KEYS.resolution] === '1K' ? 3 : 4;
  const model = String(values[OUTPUT_KEYS.model] ?? '模型2.0');
  const resolution = String(values[OUTPUT_KEYS.resolution] ?? '1K');
  return SCHEMA_POINTS[model]?.[resolution] ?? 3;
}

/** 生成数量：默认张数 × 已显示的方向 / 版式类多选项数量。 */
function selectionCount(value: SchemaValue | undefined) {
  return Array.isArray(value) ? value.length : 0;
}

function poseGroups(tool: SchemaTool, values: SchemaValues, images: SchemaImages) {
  const read = (label: string) => values[fieldKey(tool, label)?.id ?? ''];
  const mode = read('参考姿势');
  if (mode === '以图换姿') {
    const slot = tool.uploads.find((item) => item.label === '姿势参考图');
    return Math.max(1, slot ? images[slot.id]?.length ?? 0 : 0);
  }
  if (mode !== '文字换姿') return 4;
  return Math.max(1, textPoseCount(values));
}

export function textPoseCount(values: SchemaValues) {
  const angles = selectionCount(values['changepose-f1']);
  const gestures = selectionCount(values['changepose-f2']);
  const chips = values['pose-chips'];
  const quick = Array.isArray(chips) ? chips.length : angles * gestures || angles + gestures;
  return quick + String(values['changepose-desc'] ?? '').split(/[\n|｜]/).filter(line => line.trim()).length;
}

function poseStyles(values: SchemaValues) {
  return values['changepose-f4'] ? selectionCount(values['pose-styles']) : 0;
}

export function updatePoseOptions(tool: SchemaTool, values: SchemaValues, field: SchemaField): SchemaValues {
  if (tool.slug !== 'change-pose' || !['快捷角度', '快捷手势'].includes(field.label)) return values;
  const mode = fieldKey(tool, '参考姿势');
  return mode && selectionCount(values[field.id]) ? { ...values, [mode.id]: '文字换姿' } : values;
}

function batchOutput(tool: SchemaTool, values: SchemaValues, images: SchemaImages) {
  if (!['image-translate-pro', 'white-bg-pro', 'ai-cutout'].includes(tool.slug)) return undefined;
  const sourceCount = images.u1?.length ?? 0;
  const inputs = Math.max(1, sourceCount);
  const perItem = Math.max(1, Number(values[OUTPUT_KEYS.count]) || 1);
  const inputLabel = sourceCount ? `${sourceCount} 张原图` : '按 1 张原图预估';
  if (tool.slug === 'ai-cutout') return { total: inputs, formula: `${inputLabel}，每张抠图一次` };
  if (tool.slug === 'image-translate-pro') {
    const target = fieldKey(tool, '目标语言');
    const languages = target ? selectionCount(values[target.id]) : 0;
    return {
      total: inputs * languages * perItem,
      formula: `${inputLabel} × ${languages} 种语言 × 每种 ${perItem} 张`,
    };
  }
  return { total: inputs * perItem, formula: `${inputLabel} × 每张生成 ${perItem} 张` };
}

export function exclusiveGroups(values: SchemaValues) {
  const cameras = values['exclusive-camera'];
  const selected = values['exclusive-gesture'];
  if (!Array.isArray(cameras) || !cameras.length || !Array.isArray(selected)) return [];
  const custom = String(values['exclusive-custom'] ?? '').split('\n').map(line => line.trim()).filter(Boolean);
  const gestures = [...selected, ...Array.from(new Set(custom)).slice(0, 6)];
  if (!gestures.length) return [];
  if (values['exclusive-combo'] === '一一配对') {
    return Array.from({ length: Math.max(cameras.length, gestures.length) }, (_, i) =>
      cameras[i % cameras.length] + '·' + gestures[i % gestures.length]);
  }
  return cameras.flatMap(camera => gestures.map(gesture => camera + '·' + gesture));
}

export function schemaTotalImages(tool: SchemaTool, values: SchemaValues, images: SchemaImages = {}): number {
  const batch = batchOutput(tool, values, images);
  if (batch) return batch.total;
  const base = Math.max(1, Number(values[OUTPUT_KEYS.count] ?? 1) || 1);
  if (tool.slug === 'body-adjust') {
    return base * Math.max(1, images.u1?.length ?? 0) * Math.max(1, selectionCount(values['bodyadjust-f0']));
  }
  if (tool.slug === 'garment-recolor') {
    return base * Math.max(1, images.u1?.length ?? 0) * Math.max(1, selectionCount(values['garmentrecolor-f0']));
  }
  if (tool.slug === 'set-fission') {
    return base * Math.max(1, images.u1?.length ?? 0) * Math.max(1, selectionCount(values['setfission-f0']));
  }
  if (tool.slug === 'garment-set') {
    return base * Math.max(1, selectionCount(values['garmentset-f0']));
  }
  if (tool.slug === 'print-crop') {
    return base * Math.max(1, images.u1?.length ?? 0);
  }
  if (tool.slug === 'face-swap' || tool.slug === 'scene-swap') {
    return base * Math.max(1, images.u1?.length ?? 0) * Math.max(1, images.u2?.length ?? 0);
  }
  if (tool.slug === 'swap-model' || tool.slug === 'scene-match' || tool.slug === 'camera-lens') return base * Math.max(1, images.u1?.length ?? 0);
  const multiplier = visibleFields(tool, values)
    .filter((field) => field.multiple && /裂变方向|裂变选择|目标版式|目标画风|主题风格库|目标语言|承印品类|商品底色/.test(field.label))
    .reduce((product, field) => {
      const value = values[field.id];
      const length = Array.isArray(value) ? value.length : 0;
      return product * Math.max(1, length);
    }, 1);
  if (tool.slug === 'change-pose') return base * Math.max(1, images.u1?.length ?? 0) * poseGroups(tool, values, images) * Math.max(1, poseStyles(values));
  if (tool.slug === 'exclusive-shoot') {
    const garments = images.u1?.length ?? 0;
    const groups = exclusiveGroups(values).length;
    return garments * groups * base;
  }
  if (tool.slug === 'allover-extract') {
    const shape = visibleFields(tool, values).find((field) => field.label === '输出形态');
    const perSet = shape && values[shape.id] === '平铺 + 单元' ? 2 : 1;
    const sources = Math.max(1, images.u1?.length ?? 0);
    return sources * base * perSet;
  }
  if (tool.slug === 'material-bond' || tool.slug === 'seamless-pattern') {
    return Math.max(1, images.u1?.length ?? 0) * base;
  }
  if (tool.slug === 'skin-design') {
    const source = visibleFields(tool, values).find((field) => field.label === '创作来源');
    const theme = visibleFields(tool, values).find((field) => field.label === '主题风格库');
    const stepper = visibleFields(tool, values).find((field) => field.label === 'AI 自动铺不同主题');
    const byLibrary = String(values[source?.id ?? ''] ?? '') === '按主题风格库';
    const themes = byLibrary && theme ? selectionCount(values[theme.id]) : 0;
    const extra = stepper ? Math.max(0, Number(values[stepper.id] ?? 0) || 0) : 0;
    return base * Math.max(1, themes + extra);
  }
  return base * multiplier;
}

export function resolvePoints(tool: SchemaTool, values: SchemaValues, images: SchemaImages = {}): number {
  return schemaTotalImages(tool, values, images) * schemaPointsPerImage(values, tool);
}

export function schemaOutputCount(tool: SchemaTool, values: SchemaValues, images: SchemaImages = {}): number {
  return schemaTotalImages(tool, values, images);
}

/** 目标站式张数公式（当前覆盖印花效果图的品类 × 底色单元）。 */
export function schemaTotalHint(tool: SchemaTool, values: SchemaValues, images: SchemaImages = {}): string | undefined {
  if (tool.slug === 'seamless-pattern') {
    const motifs = images.u1?.length ?? 0;
    if (motifs < 2) return undefined;
    return `=${motifs} 张图案 × 每张 ${values[OUTPUT_KEYS.count]} 套 = 共 ${schemaTotalImages(tool, values, images)} 张`;
  }
  if (tool.slug === 'garment-recolor') {
    const models = Math.max(1, images.u1?.length ?? 0);
    const colors = Math.max(1, selectionCount(values['garmentrecolor-f0']));
    if (models === 1 && colors === 1) return undefined;
    return `${models} 张模特图 × ${colors} 个颜色 × 每色 ${values[OUTPUT_KEYS.count]} 张 = 共 ${schemaTotalImages(tool, values, images)} 张`;
  }
  if (tool.slug === 'set-fission') {
    const models = Math.max(1, images.u1?.length ?? 0);
    const directions = Math.max(1, selectionCount(values['setfission-f0']));
    return `${models} 张模特图 × ${directions} 个裂变方向 × 每方向 ${values[OUTPUT_KEYS.count]} 张 = 共 ${schemaTotalImages(tool, values, images)} 张`;
  }
  if (tool.slug === 'real-tryon' || tool.slug === 'shoe-tryon') return `共计 ${schemaTotalImages(tool, values, images)} 张`;
  const batch = batchOutput(tool, values, images);
  if (batch) return `${batch.formula}，共 ${batch.total} 张`;
  if (tool.slug === 'change-pose') {
    const groups = poseGroups(tool, values, images);
    const perGroup = Math.max(1, Number(values[OUTPUT_KEYS.count]) || 1);
    const models = Math.max(1, images.u1?.length ?? 0);
    const styles = poseStyles(values);
    return (models > 1 ? models + ' 张模特图 × ' : '') + groups + ' 组姿势' +
      (styles ? ' × ' + styles + ' 种风格' : '') + ' × 每组 ' + perGroup + ' 张 = 共 ' + schemaTotalImages(tool, values, images) + ' 张';
  }
  if (tool.slug === 'exclusive-shoot') {
    const garments = images.u1?.length ?? 0;
    const groups = exclusiveGroups(values).length;
    return garments + ' 款 × ' + groups + ' 组 × 每组 ' + values[OUTPUT_KEYS.count] + ' 张 = ' + schemaTotalImages(tool, values, images) + ' 张';
  }
  if (tool.slug === 'camera-lens' && images.u1?.length > 1) {
    return images.u1.length + ' 张原图 × 每张 ' + values[OUTPUT_KEYS.count] + ' 张 = 共 ' + schemaTotalImages(tool, values, images) + ' 张';
  }
  if (tool.slug === 'print-crop') {
    const sources = Math.max(1, images.u1?.length ?? 0);
    return sources + ' 张商品图 × 每套 ' + values[OUTPUT_KEYS.count] + ' 张 = 共 ' + schemaTotalImages(tool, values, images) + ' 张';
  }
  if (tool.slug === 'allover-extract') {
    const shape = visibleFields(tool, values).find((field) => field.label === '输出形态');
    const perSet = shape && values[shape.id] === '平铺 + 单元' ? 2 : 1;
    const sources = Math.max(1, images.u1?.length ?? 0);
    const count = Math.max(1, Number(values[OUTPUT_KEYS.count] ?? 1) || 1);
    return `${sources} 张商品图 × ${count} 套 × 每套 ${perSet} 张（平铺${perSet > 1 ? ' + 单元' : '花纹图'}） = 共 ${sources * count * perSet} 张`;
  }
  if (tool.slug === 'print-mockup') {
    const category = visibleFields(tool, values).find((field) => field.label === '承印品类');
    const color = visibleFields(tool, values).find((field) => field.label === '商品底色');
    const categories = category ? selectionCount(values[category.id]) : 0;
    const colors = color ? selectionCount(values[color.id]) : 0;
    const count = Math.max(1, Number(values[OUTPUT_KEYS.count] ?? 1) || 1);
    const units = Math.max(1, categories) * Math.max(1, colors);
    return `=1 张设计稿 × ${units} 个出图单元 × 每个 ${count} 张 = 共 ${units * count} 张`;
  }
  return tool.outputs.totalHint;
}
