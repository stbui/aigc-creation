import { expect, it } from 'vitest';
import { togglePose } from '../pose-options';
import { createSchemaValues, OUTPUT_KEYS, schemaMissingSteps, schemaTotalHint, schemaTotalImages } from '../schema-logic';
import { SCHEMA_TOOL_MAP } from '../tool-schema';

const pose = SCHEMA_TOOL_MAP['change-pose'];
const camera = SCHEMA_TOOL_MAP['camera-lens'];
const photos = Array.from({ length: 6 }, (_, index) => ({ id: String(index), name: '原图', url: 'blob:' + index }));

it('手势先选时单独保留，成组角度可补齐和撤销', () => {
  const solo = togglePose([], '单手叉腰');
  const angles = togglePose(solo, '正侧背一套');
  expect(angles).toEqual(['·单手叉腰', '正面', '侧面', '背面']);
  const paired = togglePose(angles, '轻拨头发');
  expect(togglePose(paired, '轻拨头发')).toEqual(angles);
  expect(togglePose(paired, '正侧背一套')).toEqual(solo);
  expect(togglePose(paired.slice(0, 3), '正侧背一套')).toEqual(paired);
});

it('换姿按当前模式、有效文本行和已启用风格计数', () => {
  const values = createSchemaValues(pose);
  expect(schemaTotalImages(pose, values)).toBe(4);
  values['changepose-f3'] = '文字换姿';
  expect(schemaMissingSteps(pose, {}, values)).toEqual(['请先上传模特图', '请先添加至少一组目标姿势']);
  values['changepose-desc'] = '站姿 | 走姿｜ \n坐姿';
  values['pose-chips'] = ['背面'];
  values['pose-styles'] = ['自然', '复古'];
  expect(schemaTotalImages(pose, values)).toBe(4);
  values['changepose-f4'] = true;
  expect(schemaTotalHint(pose, values, {})).toBe('4 组姿势 × 2 种风格 × 每组 1 张 = 共 8 张');
  expect(schemaMissingSteps(pose, { u1: photos }, values)).toEqual(['单次最多生成 30 张，请减少模特图、姿势组数或每组张数']);
  values['changepose-f3'] = '以图换姿';
  expect(schemaTotalImages(pose, values, { 'u-pose': photos })).toBe(12);
  expect(pose.uploads[1].max).toBe(30);
});

it('相机镜头默认侧拍、中景和保真，所有示例独立，30 张可提交', () => {
  const values = createSchemaValues(camera);
  expect(values).toMatchObject({ 'cameralens-f0': '侧拍', 'cameralens-f1': '中景', 'cameralens-f2': '', 'camera-lens-lock': true });
  const images = camera.sections.flatMap(section => section.fields[0].options!.map(option => option.image));
  expect(images.every(Boolean)).toBe(true);
  expect(new Set(images).size).toBe(48);
  values[OUTPUT_KEYS.count] = '5';
  expect(schemaTotalImages(camera, values, { u1: photos })).toBe(30);
  expect(schemaMissingSteps(camera, { u1: photos }, values)).toEqual([]);
  values[OUTPUT_KEYS.count] = '6';
  expect(schemaMissingSteps(camera, { u1: photos }, values)).toEqual(['单次最多生成 30 张，请减少原图或生成张数']);
});
