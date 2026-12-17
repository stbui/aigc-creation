import { expect, it } from 'vitest';
import { OUTPUT_KEYS, createSchemaValues, schemaMissingSteps, schemaTotalHint, schemaTotalImages } from '../schema-logic';
import { SCHEMA_TOOL_MAP } from '../tool-schema';

const tool = SCHEMA_TOOL_MAP['print-crop'];
const pictures = Array.from({ length: 10 }, (_, index) => ({
  id: String(index),
  name: '带图案的商品图',
  url: 'blob:' + index,
}));

it('图案裁剪复刻源站上传限制与默认配置', () => {
  const values = createSchemaValues(tool);
  const [upload] = tool.uploads;

  expect(upload.max).toBe(10);
  expect(values['printcrop-f0']).toBe('通用');
  expect(values[OUTPUT_KEYS.ratio]).toBe('1:1');
  expect(values[OUTPUT_KEYS.count]).toBe('1');
  expect(tool.sections.find((section) => section.title === '补充描述')?.fields[0].maxLength).toBe(500);
  expect(tool.sections.find((section) => section.title === '补充描述')?.fields[0].aiWrite).toBeUndefined();
  expect(tool.sections.find((section) => section.title === '补充描述')?.fields[0].required).toBeFalsy();
  expect(tool.uploads[0].samples).toHaveLength(6);
  expect(tool.uploads[0].samples[0].url).toContain('/pod/sample/printed-1.webp');
  expect(tool.uploads[0].samples[5].url).toContain('/pod/sample/printed-6.png');
});

it('图案裁剪按商品图数量乘生成套数计算，并在未上传时提示', () => {
  const values = createSchemaValues(tool);

  expect(schemaMissingSteps(tool, {}, values)).toEqual(['请先上传带图案的商品图']);

  values[OUTPUT_KEYS.count] = '3';
  const images = { u1: pictures.slice(0, 2) };
  expect(schemaMissingSteps(tool, images, values)).toEqual([]);
  expect(schemaTotalImages(tool, values, images)).toBe(6);
  expect(schemaTotalHint(tool, values, images)).toBe('2 张商品图 × 每套 3 张 = 共 6 张');
});
