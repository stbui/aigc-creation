import { expect, it } from 'vitest';
import { OUTPUT_KEYS, createSchemaValues, schemaMissingSteps, schemaTotalHint, schemaTotalImages } from '../schema-logic';
import { SCHEMA_TOOL_MAP } from '../tool-schema';

const tool = SCHEMA_TOOL_MAP['allover-extract'];
const pictures = Array.from({ length: 5 }, (_, index) => ({
  id: String(index),
  name: '满印商品图',
  url: 'blob:' + index,
}));

it('满印提取复刻源站上传限制与默认配置', () => {
  const values = createSchemaValues(tool);
  const [upload] = tool.uploads;

  expect(upload.label).toBe('上传满印商品图');
  expect(upload.max).toBe(5);
  expect(values['alloverextract-f0']).toBe('边框定位花');
  expect(values['alloverextract-f1']).toBe('平铺 + 单元');
  expect(values['alloverextract-f2']).toBe('标准修复');
  expect(values[OUTPUT_KEYS.ratio]).toBe('1:1');
  expect(values[OUTPUT_KEYS.count]).toBe('1');
  expect(tool.sections.find((section) => section.title === '补充描述')?.fields[0].maxLength).toBe(500);
});

it('满印提取按多图、套数和输出形态计算', () => {
  const values = createSchemaValues(tool);
  expect(schemaMissingSteps(tool, {}, values)).toEqual(['请先上传满印商品图']);

  values[OUTPUT_KEYS.count] = '3';
  const images = { u1: pictures.slice(0, 2) };
  expect(schemaMissingSteps(tool, images, values)).toEqual([]);
  expect(schemaTotalImages(tool, values, images)).toBe(12);
  expect(schemaTotalHint(tool, values, images)).toBe('2 张商品图 × 3 套 × 每套 2 张（平铺 + 单元） = 共 12 张');

  values['alloverextract-f1'] = '平铺花纹图';
  expect(schemaTotalImages(tool, values, images)).toBe(6);
  expect(schemaTotalHint(tool, values, images)).toBe('2 张商品图 × 3 套 × 每套 1 张（平铺花纹图） = 共 6 张');
});
