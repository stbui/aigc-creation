import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AuthProvider } from '../../../context/AuthContext';
import { RealTryon } from '../RealTryon';
import { SCHEMA_TOOL_MAP } from '../tool-schema';
import { createSchemaValues, OUTPUT_KEYS, resolvePoints, schemaMissingSteps, schemaTotalImages } from '../schema-logic';

const tool = SCHEMA_TOOL_MAP['set-fission'];
const button = (name: string) => screen.getByRole('button', { name });

it('跨组选择姿势，智能美学与手选互斥，新建任务重置方向', () => {
  render(<AuthProvider><RealTryon tool={tool} /></AuthProvider>);
  expect(tool.uploads.map(slot => slot.max)).toEqual([5, 3, 1, 1]);
  fireEvent.click(screen.getByTitle(tool.uploads[0].samples[0].url));
  expect(screen.getByRole('button', { name: /开始生成/ })).toBeDisabled();
  fireEvent.click(button('姿态裂变'));
  fireEvent.click(button('光影裂变'));
  fireEvent.click(button('重心偏移站'));
  fireEvent.click(button('秀场直线走'));
  expect(screen.getByText('已选 2')).toBeInTheDocument();
  fireEvent.click(button('老钱风'));
  expect(button('智能美学')).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(button('老钱风'));
  expect(button('智能美学')).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(button('自行选择'));
  fireEvent.click(button('湖边芦苇'));
  expect(button('湖边芦苇')).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(button('9宫格'));
  expect(screen.getByRole('button', { name: /开始生成 2 张.*6 点数/ })).toBeEnabled();
  fireEvent.click(button('+ 新建任务'));
  expect(button('单图')).toHaveAttribute('aria-pressed', 'true');
  expect(button('姿态裂变')).toHaveAttribute('aria-pressed', 'false');
  expect(button('重心偏移站')).toHaveAttribute('aria-pressed', 'false');
});

it('模特数乘方向数乘每方向张数，参考图不参与计数，最多 30 张', () => {
  const values = createSchemaValues(tool);
  const models = tool.uploads[0].samples.slice(0, 5).map(item => ({ ...item, id: item.name }));
  const images = { u1: models, u2: models.slice(0, 3) };
  expect(schemaMissingSteps(tool, images, values)).toEqual(['请至少选择一个裂变方向']);
  values['setfission-f0'] = ['姿态裂变', '角度裂变'];
  values[OUTPUT_KEYS.count] = '3';
  expect(schemaTotalImages(tool, values, images)).toBe(30);
  expect(resolvePoints(tool, values, images)).toBe(90);
  expect(schemaMissingSteps(tool, images, values)).toEqual([]);
  values[OUTPUT_KEYS.count] = '4';
  expect(schemaMissingSteps(tool, images, values)).toEqual(['单次最多生成 30 张，请减少模特图、裂变方向或生成张数']);
});
