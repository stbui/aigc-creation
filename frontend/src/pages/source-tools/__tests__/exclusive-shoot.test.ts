import { expect, it } from 'vitest';
import { createSchemaValues, exclusiveGroups, OUTPUT_KEYS, resolvePoints, schemaMissingSteps, schemaTotalImages } from '../schema-logic';
import { SCHEMA_TOOL_MAP } from '../tool-schema';

const tool = SCHEMA_TOOL_MAP['exclusive-shoot'];
const images = {
  u1: Array.from({ length: 5 }, (_, i) => ({ id: String(i), name: '服装', url: 'blob:' + i })),
  u2: [{ id: 'model', name: '模特', url: 'blob:model' }],
};

it('默认正侧背三组，空服装零点，配对循环短列表', () => {
  const values = createSchemaValues(tool);
  expect(values[OUTPUT_KEYS.ratio]).toBe('3:4');
  expect(values['exclusive-solid']).toBe('浅灰');
  expect(resolvePoints(tool, values)).toBe(0);
  values['exclusive-gesture'] = ['自然垂手', '单手叉腰'];
  expect(exclusiveGroups(values)).toHaveLength(6);
  values['exclusive-combo'] = '一一配对';
  expect(exclusiveGroups(values)).toEqual(['正面·自然垂手', '正侧面·单手叉腰', '背面·自然垂手']);
});

it('自定义手势独立去重取前六条，同名预设保留', () => {
  const values = createSchemaValues(tool);
  values['exclusive-custom'] = '挥手\n自然垂手\n挥手\n举手\n比心\n招手\n抱臂\n第七条';
  expect(exclusiveGroups(values)).toHaveLength(21);
  values['exclusive-gesture'] = [];
  expect(exclusiveGroups(values)).toHaveLength(18);
});

it('五款每组四张达到上限，新增自定义手势超限', () => {
  const values = createSchemaValues(tool);
  values[OUTPUT_KEYS.count] = '4';
  expect(schemaTotalImages(tool, values, images)).toBe(60);
  expect(schemaMissingSteps(tool, images, values)).toEqual([]);
  values['exclusive-custom'] = '举手\n挥手';
  expect(schemaTotalImages(tool, values, images)).toBe(180);
  expect(schemaMissingSteps(tool, images, values)[0]).toContain('60 张');
});
