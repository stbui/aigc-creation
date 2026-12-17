import { expect, it } from 'vitest';
import { createSchemaValues, OUTPUT_KEYS, resolvePoints, schemaTotalHint, schemaTotalImages } from '../schema-logic';
import { SCHEMA_TOOL_MAP } from '../tool-schema';

const tool = SCHEMA_TOOL_MAP['seamless-pattern'];
const motifs = tool.uploads[0].samples.map(sample => ({ ...sample, id: sample.name }));

it('单张隐藏公式，多图按每张套数同步总量与点数', () => {
  const values = createSchemaValues(tool);
  expect(schemaTotalHint(tool, values, { u1: motifs.slice(0, 1) })).toBeUndefined();
  const pair = { u1: motifs.slice(0, 2) };
  expect(schemaTotalHint(tool, values, pair)).toBe('=2 张图案 × 每张 1 套 = 共 2 张');
  expect(resolvePoints(tool, values, pair)).toBe(6);
  values[OUTPUT_KEYS.count] = '8';
  const batch = { u1: motifs.slice(0, 4) };
  expect(schemaTotalImages(tool, values, batch)).toBe(32);
  expect(resolvePoints(tool, values, batch)).toBe(96);
});
