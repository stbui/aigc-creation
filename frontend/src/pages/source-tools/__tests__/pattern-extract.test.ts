import { expect, it } from 'vitest';
import { createSchemaValues, isFieldVisible, schemaMissingSteps, validateSchema } from '../schema-logic';
import { allSchemaFields } from '../schema-logic';
import { SCHEMA_TOOL_MAP } from '../tool-schema';

const tool = SCHEMA_TOOL_MAP['pattern-extract'];

it('印花提取复刻源站上传限制与默认配置', () => {
  const values = createSchemaValues(tool);
  const [upload] = tool.uploads;

  expect(upload.label).toBe('上传带图案的商品图');
  expect(upload.max).toBe(1);
  expect(values['patternextract-f0']).toBe('本地精确提取');
  expect(values['patternextract-f1']).toBe('通用');
  expect(values['patternextract-f2']).toBe('白底');
  expect(values['patternextract-x50']).toBe(1);
  expect(allSchemaFields(tool).find((field) => field.id === 'patternextract-x50')?.min).toBe(0.6);
  expect(allSchemaFields(tool).find((field) => field.id === 'patternextract-x50')?.max).toBe(1.5);
  expect(allSchemaFields(tool).find((field) => field.id === 'patternextract-x50')?.step).toBe(0.05);
  expect(schemaMissingSteps(tool, {}, values)).toEqual(['请先上传带图案的商品图']);
});

it('本地精确提取显示框选配置，AI 智能提取隐藏本地配置', () => {
  const values = createSchemaValues(tool);
  const mask = allSchemaFields(tool).find((field) => field.kind === 'mask')!;
  const tolerance = allSchemaFields(tool).find((field) => field.label === '分离容差')!;
  const background = allSchemaFields(tool).find((field) => field.label === '输出底色')!;

  expect(isFieldVisible(tool, mask, values)).toBe(true);
  expect(isFieldVisible(tool, tolerance, values)).toBe(true);
  expect(isFieldVisible(tool, background, values)).toBe(true);

  values['patternextract-f0'] = 'AI 智能提取';
  expect(isFieldVisible(tool, mask, values)).toBe(false);
  expect(isFieldVisible(tool, tolerance, values)).toBe(false);
  expect(isFieldVisible(tool, background, values)).toBe(false);
});

it('框选区域为本地提取可选项，AI 提取时隐藏且不校验', () => {
  const values = createSchemaValues(tool);
  const images = { u1: [{ id: 'source', name: '印花图', url: 'blob:source' }] };
  const mask = allSchemaFields(tool).find((field) => field.kind === 'mask')!;

  expect(validateSchema(tool, images, values)[mask.id]).toBeUndefined();
  values[mask.id] = 1;
  expect(validateSchema(tool, images, values)[mask.id]).toBeUndefined();
  values['patternextract-f0'] = 'AI 智能提取';
  expect(validateSchema(tool, images, values)[mask.id]).toBeUndefined();
});
