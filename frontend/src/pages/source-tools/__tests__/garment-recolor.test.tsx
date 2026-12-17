import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AuthProvider } from '../../../context/AuthContext';
import { RealTryon } from '../RealTryon';
import { SCHEMA_TOOL_MAP } from '../tool-schema';
import { COLOR_GROUPS } from '../schema-colors';
import { createSchemaValues, OUTPUT_KEYS, resolvePoints, schemaMissingSteps, schemaTotalImages } from '../schema-logic';

const tool = SCHEMA_TOOL_MAP['garment-recolor'];
const colors = COLOR_GROUPS.flatMap(group => group.colors.map(item => item.name));

function openPanel() {
  render(<AuthProvider><RealTryon tool={tool} /></AuthProvider>);
  fireEvent.click(screen.getByTitle(tool.uploads[0].samples[0].url));
  fireEvent.click(screen.getByRole('button', { name: '替换颜色' }));
  return within(screen.getByRole('region', { name: '替换颜色' }));
}

it('选满六色后只能取消或移除已选色，关闭保留，新建清空', () => {
  expect(COLOR_GROUPS).toHaveLength(16);
  expect(new Set(colors).size).toBe(172);
  const panel = openPanel();
  for (const name of colors.slice(0, 6)) fireEvent.click(panel.getByTitle(name));
  expect(panel.getByTitle(colors[6])).toBeDisabled();
  fireEvent.click(panel.getByLabelText('移除杏仁油色'));
  expect(panel.getByTitle(colors[6])).toBeEnabled();
  fireEvent.click(panel.getByTitle(colors[6]));
  fireEvent.click(panel.getByLabelText('关闭'));
  expect(screen.getByRole('button', { name: /开始生成 6 张.*18 点数/ })).toBeEnabled();
  fireEvent.click(screen.getByText('+ 新建任务'));
  expect(screen.queryByLabelText('移除法国香草')).toBeNull();
  expect(screen.getByRole('button', { name: /开始生成/ })).toBeDisabled();
});

it('搜索支持空态，自定义色去重，点击确定后可在表单移除', () => {
  const panel = openPanel();
  const search = panel.getByLabelText('颜色名称');
  fireEvent.change(search, { target: { value: '无匹配色名' } });
  expect(panel.getByText('没有匹配的颜色')).toBeInTheDocument();
  fireEvent.change(search, { target: { value: '' } });
  const edit = panel.getByRole('button', { name: '自定义' });
  fireEvent.click(edit);
  const hex = COLOR_GROUPS[0].colors[0].hex;
  fireEvent.change(panel.getByLabelText('选择颜色'), { target: { value: hex } });
  fireEvent.click(panel.getByText('添加'));
  fireEvent.click(edit);
  expect(panel.getByText('添加')).toBeDisabled();
  fireEvent.click(panel.getByText('确定'));
  fireEvent.click(screen.getByLabelText('移除自定义 ' + hex.toUpperCase()));
  expect(screen.getByRole('button', { name: /开始生成/ })).toBeDisabled();
});

it('模特数 × 颜色数 × 每色张数，允许 30 张并拦截超限', () => {
  const values = createSchemaValues(tool);
  const images = { u1: tool.uploads[0].samples.slice(0, 5).map(item => ({ ...item, id: item.name })) };
  expect(schemaMissingSteps(tool, images, values)).toEqual(['请先添加替换颜色']);
  values['garmentrecolor-f0'] = colors.slice(0, 3);
  values[OUTPUT_KEYS.count] = '2';
  expect(schemaTotalImages(tool, values, images)).toBe(30);
  expect(resolvePoints(tool, values, images)).toBe(90);
  expect(schemaMissingSteps(tool, images, values)).toEqual([]);
  values[OUTPUT_KEYS.count] = '3';
  expect(schemaMissingSteps(tool, images, values)).toEqual(['单次最多生成 30 张，请减少模特图、颜色或生成张数']);
});
