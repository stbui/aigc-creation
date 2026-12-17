import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AuthProvider } from '../../../context/AuthContext';
import { RealTryon } from '../RealTryon';
import { SCHEMA_TOOL_MAP } from '../tool-schema';
import { createSchemaValues, OUTPUT_KEYS, resolvePoints, schemaMissingSteps, schemaTotalImages } from '../schema-logic';

const tool = SCHEMA_TOOL_MAP['body-adjust'];

it('身材可多选和取消，局部和体态选项独立，新建任务清空选择', () => {
  render(<AuthProvider><RealTryon tool={tool} /></AuthProvider>);
  fireEvent.click(screen.getByTitle(tool.uploads[0].samples[0].url));
  expect(screen.getByRole('button', { name: /开始生成/ })).toBeDisabled();
  const slim = screen.getByRole('button', { name: /微瘦一档/ });
  fireEvent.click(slim);
  fireEvent.click(screen.getByText('微胖一档'));
  fireEvent.click(screen.getByText('腰更细'));
  fireEvent.click(screen.getByText('看起来更高'));
  expect(screen.getByText('已选 2 档')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /开始生成 2 张.*6 点数/ })).toBeEnabled();
  fireEvent.click(slim);
  expect(screen.getByText('已选 1 档')).toBeInTheDocument();
  expect(screen.getByText('腰更细')).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByText('+ 新建任务'));
  expect(screen.queryByText(/已选.*档/)).toBeNull();
  expect(screen.getByText('腰更细')).toHaveAttribute('aria-pressed', 'false');
  expect(screen.getByText('看起来更高')).toHaveAttribute('aria-pressed', 'false');
  expect(screen.getByRole('button', { name: /开始生成/ })).toBeDisabled();
});

it('按模特数、档数、每组张数计费，允许 30 张并拦截超限', () => {
  const values = createSchemaValues(tool);
  expect(schemaMissingSteps(tool, {}, values)).toEqual(['请先上传模特图', '请先选择整体身材']);
  const images = { u1: tool.uploads[0].samples.slice(0, 5).map(item => ({ ...item, id: item.name })) };
  values['bodyadjust-f0'] = ['明显变瘦', '微胖一档'];
  values['bodyadjust-f1'] = ['腰更细', '肩更宽'];
  values[OUTPUT_KEYS.count] = '3';
  values[OUTPUT_KEYS.model] = '模型2.5';
  values[OUTPUT_KEYS.resolution] = '4K';
  expect(schemaTotalImages(tool, values, images)).toBe(30);
  expect(resolvePoints(tool, values, images)).toBe(180);
  expect(schemaMissingSteps(tool, images, values)).toEqual([]);
  values[OUTPUT_KEYS.count] = '4';
  expect(schemaMissingSteps(tool, images, values)).toEqual(['单次最多生成 30 张，请减少模特图数量、身材档数或每组张数']);
});
