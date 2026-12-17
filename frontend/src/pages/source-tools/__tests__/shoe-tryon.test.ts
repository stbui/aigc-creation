import { expect, it } from 'vitest';
import { OUTPUT_KEYS, createSchemaValues, resolvePoints, schemaMissingSteps, schemaTotalHint, schemaTotalImages, uploadLimit } from '../schema-logic';
import { SCHEMA_TOOL_MAP } from '../tool-schema';

const tool = SCHEMA_TOOL_MAP['shoe-tryon'];
const [product, model] = tool.uploads;
const pictures = Array.from({ length: 6 }, (_, index) => ({ id: String(index), name: '参考图', url: 'blob:' + index }));

it('单视角只添加一张鞋图，多视角可添加六张，模特参考图独立限六张', () => {
  const values = createSchemaValues(tool);
  expect(values['shoetryon-f0']).toBe('单视角图');
  expect(values[OUTPUT_KEYS.ratio]).toBe('3:4');
  expect(uploadLimit(tool, product, values)).toBe(1);
  expect(uploadLimit(tool, model, values)).toBe(6);
  values['shoetryon-f0'] = '多视角图';
  expect(uploadLimit(tool, product, values)).toBe(6);
  expect(uploadLimit(tool, model, values)).toBe(6);
  expect(product.samples).toHaveLength(6);
});

it('按鞋图和模特图顺序提示缺失步骤', () => {
  const values = createSchemaValues(tool);
  expect(schemaMissingSteps(tool, {}, values)).toEqual(['请先上传鞋子图', '请先选择模特参考图']);
  expect(schemaMissingSteps(tool, { u1: pictures.slice(0, 1) }, values)).toEqual(['请先选择模特参考图']);
});

it('多视角和多模特不乘张数，分辨率单价独立于可选模型', () => {
  const values = createSchemaValues(tool);
  values['shoetryon-f0'] = '多视角图';
  values[OUTPUT_KEYS.count] = '8';
  const inputs = { u1: pictures, u2: pictures };
  expect(schemaMissingSteps(tool, inputs, values)).toEqual([]);
  expect(schemaTotalImages(tool, values, inputs)).toBe(8);
  expect(schemaTotalHint(tool, values, inputs)).toBe('共计 8 张');
  expect(tool.outputs.model).toBeUndefined();
  expect(resolvePoints(tool, values, inputs)).toBe(24);
  for (const resolution of ['2K', '4K']) {
    values[OUTPUT_KEYS.resolution] = resolution;
    expect(resolvePoints(tool, values, inputs)).toBe(32);
  }
});
