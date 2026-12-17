import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AuthProvider } from '../../../context/AuthContext';
import { RealTryon } from '../RealTryon';
import { SCHEMA_TOOL_MAP } from '../tool-schema';
import { createSchemaValues, OUTPUT_KEYS, schemaMissingSteps, schemaTotalImages } from '../schema-logic';
import { FACE_LIBRARY } from '../schema-libraries';

const tool = SCHEMA_TOOL_MAP['face-swap'];

it('人脸库和快捷卡片同步多选，关闭后保留选择，新建任务清空选择', () => {
  render(<AuthProvider><RealTryon tool={tool} /></AuthProvider>);
  fireEvent.click(screen.getByTitle(tool.uploads[0].samples[0].url));
  fireEvent.click(screen.getByTitle('彤彤'));
  fireEvent.click(screen.getByRole('button', { name: '更多目标人脸' }));
  const library = within(screen.getByRole('region', { name: '目标人脸' }));
  expect(library.getAllByRole('button', { pressed: false })).toHaveLength(61);
  fireEvent.click(library.getByTitle('慧珍'));
  fireEvent.click(library.getByLabelText('关闭'));
  expect(screen.getByTitle('慧珍')).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: /开始生成 2 张.*6 点数/ })).toBeEnabled();
  fireEvent.click(screen.getByText('自定义描述'));
  expect(screen.getByRole('button', { name: /开始生成/ })).toBeDisabled();
  fireEvent.click(screen.getByText('+ 新建任务'));
  expect(screen.queryByTitle('慧珍')).toBeNull();
  expect(screen.getByText('完整换脸')).toHaveAttribute('aria-pressed', 'true');
});

it('按原图、人脸和张数计算，允许 30 张并拦截超限', () => {
  const values = { ...createSchemaValues(tool), [OUTPUT_KEYS.count]: '5' };
  const images = { u1: tool.uploads[0].samples.slice(0, 2).map(item => ({ ...item, id: item.name })), u2: FACE_LIBRARY.slice(0, 3) };
  expect(schemaTotalImages(tool, values, images)).toBe(30);
  expect(schemaMissingSteps(tool, images, values)).toEqual([]);
  values[OUTPUT_KEYS.count] = '6';
  expect(schemaMissingSteps(tool, images, values)).toEqual(['单次最多生成 30 张，请减少原图、人脸或生成张数']);
});
