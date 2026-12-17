import { fireEvent, render, screen, within } from '@testing-library/react';
import { it, expect } from 'vitest';
import { AuthProvider } from '../../../context/AuthContext';
import { RealTryon } from '../RealTryon';
import { SCHEMA_TOOL_MAP } from '../tool-schema';
import { sceneCategories } from '../scene-match-data';
import { createSchemaValues, OUTPUT_KEYS, schemaMissingSteps, schemaTotalImages } from '../schema-logic';

const tool = SCHEMA_TOOL_MAP['scene-match'];

it('自行选择按点位 ID 跨类保留同名地点，切换适配模式保留选择', () => {
  render(<AuthProvider><RealTryon tool={tool} /></AuthProvider>);
  fireEvent.click(screen.getByTitle(tool.uploads[0].samples[0].url));
  fireEvent.click(screen.getByText('自行选择'));
  const submit = screen.getByRole('button', { name: /开始生成 1 张/ });
  expect(submit).toBeDisabled();
  fireEvent.click(screen.getByText('海边礁石'));
  fireEvent.click(screen.getByText('泳衣专属场景'));
  fireEvent.click(screen.getByText('海边礁石'));
  expect(submit).toBeEnabled();
  fireEvent.click(screen.getByText('AI识图适配'));
  fireEvent.click(screen.getByText('自行选择'));
  expect(screen.getByText('已选点位 2')).toBeInTheDocument();
  fireEvent.click(within(screen.getByRole('heading', { name: /细分点位/ })).getByText('清空'));
  expect(submit).toBeDisabled();
});

it('词库追加时合并分隔符，保存后可复用并删除', () => {
  render(<AuthProvider><RealTryon tool={tool} /></AuthProvider>);
  const input = screen.getByLabelText('补充要求');
  fireEvent.change(input, { target: { value: '清晨,' } });
  fireEvent.click(screen.getByText('词库'));
  fireEvent.click(screen.getByText('柔和侧光'));
  expect(input).toHaveValue('清晨，柔和侧光');
  fireEvent.click(screen.getByText('我的提示词'));
  fireEvent.click(screen.getByText(/把当前补充要求存为/));
  fireEvent.change(input, { target: { value: '' } });
  fireEvent.click(screen.getByTitle('清晨，柔和侧光'));
  expect(input).toHaveValue('清晨，柔和侧光');
  fireEvent.click(screen.getByLabelText('删除'));
  expect(screen.getByText('还没有保存的提示词')).toBeInTheDocument();
});

it('点位不倍增张数，按款式图数量限制单次 30 张', () => {
  expect(new Set(sceneCategories.flatMap(group => group.spots.map(spot => spot.id))).size).toBe(170);
  const values = createSchemaValues(tool);
  values['scenematch-f0'] = '自行选择';
  values['scenematch-spot'] = ['nature-reef', 'swim-reef'];
  values[OUTPUT_KEYS.count] = '6';
  const images = { u1: Array.from({ length: 5 }, (_, index) => ({ id: String(index), name: '款式', url: String(index) })) };
  expect(schemaTotalImages(tool, values, images)).toBe(30);
  expect(schemaMissingSteps(tool, images, values)).toEqual([]);
  values[OUTPUT_KEYS.count] = '8';
  expect(schemaMissingSteps(tool, images, values)).toEqual(['单次最多生成 30 张，请减少款式图或生成张数']);
});
