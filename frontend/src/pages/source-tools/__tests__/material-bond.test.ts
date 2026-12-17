import { expect, it } from 'vitest';
import { createSchemaValues, isFieldVisible, isUploadVisible, schemaMissingSteps, schemaTotalImages } from '../schema-logic';
import { allSchemaFields } from '../schema-logic';
import { SCHEMA_TOOL_MAP } from '../tool-schema';

const tool = SCHEMA_TOOL_MAP['material-bond'];
const product = { id: 'product', name: '商品图', url: 'blob:product' };
const material = { id: 'material', name: '素材图', url: 'blob:material' };

it('素材粘合复刻上传限制与默认配置', () => {
  const values = createSchemaValues(tool);
  const text = allSchemaFields(tool).find((field) => field.label === '文字内容')!;

  expect(tool.uploads.find((slot) => slot.id === 'u1')?.max).toBe(5);
  expect(tool.uploads.find((slot) => slot.id === 'u2')?.max).toBe(4);
  expect(values['materialbond-f0']).toBe('图案 + 文字');
  expect(values['materialbond-f1']).toBe('整图保留');
  expect(values['materialbond-f3']).toBe('智能放置');
  expect(values['materialbond-f4']).toBe('随形贴合');
  expect(text.maxLength).toBe(60);
  expect(schemaMissingSteps(tool, {}, values)).toEqual(['请先上传商品图', '请先上传贴合素材图', '请填写文字内容']);
});

it('素材粘合按模式切换素材上传、文字和字体参考入口', () => {
  const values = createSchemaValues(tool);
  const mode = allSchemaFields(tool).find((field) => field.label === '贴合模式')!;
  const materialSlot = tool.uploads.find((slot) => slot.id === 'u2')!;
  const fontSlot = tool.uploads.find((slot) => slot.id === 'u4')!;
  const processing = allSchemaFields(tool).find((field) => field.label === '素材处理方式')!;
  const text = allSchemaFields(tool).find((field) => field.label === '文字内容')!;

  expect(isUploadVisible(tool, materialSlot, values)).toBe(true);
  expect(isUploadVisible(tool, fontSlot, values)).toBe(true);
  expect(isFieldVisible(tool, processing, values)).toBe(true);
  expect(isFieldVisible(tool, text, values)).toBe(true);

  values[mode.id] = '文字贴合';
  expect(isUploadVisible(tool, materialSlot, values)).toBe(false);
  expect(isUploadVisible(tool, fontSlot, values)).toBe(true);
  expect(isFieldVisible(tool, processing, values)).toBe(false);

  values[mode.id] = '图案贴合';
  expect(isUploadVisible(tool, fontSlot, values)).toBe(false);
  expect(isFieldVisible(tool, text, values)).toBe(false);
});

it('素材粘合按商品图数量乘生成套数计算，并校验文字长度', () => {
  const values = createSchemaValues(tool);
  values['materialbond-f2'] = 'a'.repeat(61);
  const images = { u1: [product, { ...product, id: 'product-2' }], u2: [material] };
  expect(schemaMissingSteps(tool, images, values)).toContain('文字内容最多 60 字');

  values['materialbond-f2'] = '品牌印花';
  values['output-count'] = '3';
  expect(schemaMissingSteps(tool, images, values)).toEqual([]);
  expect(schemaTotalImages(tool, values, images)).toBe(6);
});
