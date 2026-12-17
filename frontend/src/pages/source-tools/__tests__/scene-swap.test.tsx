import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AuthProvider } from '../../../context/AuthContext';
import { RealTryon } from '../RealTryon';
import { SCHEMA_TOOL_MAP } from '../tool-schema';
import { backgroundsList } from '../scene-library';
import { createSchemaValues, OUTPUT_KEYS, schemaMissingSteps, schemaTotalImages } from '../schema-logic';

const tool = SCHEMA_TOOL_MAP['scene-swap'];

it('选择参考背景需要确认，取消保留原配置，新建任务恢复光照和时段', () => {
  render(<AuthProvider><RealTryon tool={tool} /></AuthProvider>);
  fireEvent.click(screen.getByTitle(tool.uploads[0].samples[0].url));
  const open = screen.getByRole('button', { name: '选择参考场景图' });
  fireEvent.click(open);
  const catalog = within(screen.getByRole('region', { name: '选择参考场景图' }));
  expect(catalog.getByText('确认使用')).toBeDisabled();
  fireEvent.click(catalog.getByText('室外'));
  expect(catalog.queryByText('温馨客厅')).toBeNull();
  fireEvent.click(catalog.getByText('礁石海岸'));
  fireEvent.click(catalog.getByText('取消'));
  expect(screen.getByRole('button', { name: /开始生成/ })).toBeDisabled();
  fireEvent.click(open);
  fireEvent.click(screen.getByText('温馨客厅'));
  fireEvent.click(screen.getByText('确认使用'));
  expect(screen.getByRole('button', { name: /开始生成/ })).toBeEnabled();
  fireEvent.click(screen.getByText('左侧光'));
  fireEvent.click(screen.getByText('夜晚'));
  fireEvent.click(screen.getByText('+ 新建任务'));
  expect(screen.getByText('正面光')).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText('白天')).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: /开始生成/ })).toBeDisabled();
});

it('模特图与场景图组合允许 30 张，超过时拦截', () => {
  expect(new Set(backgroundsList.map(item => item.url)).size).toBe(90);
  expect(tool.uploads.map(slot => slot.max)).toEqual([8, 6]);
  const values = createSchemaValues(tool);
  const images = {
    u1: tool.uploads[0].samples.slice(0, 2).map(item => ({ ...item, id: item.name })),
    u2: backgroundsList.slice(0, 3).map(item => ({ ...item, id: item.name })),
  };
  values[OUTPUT_KEYS.count] = '5';
  expect(schemaTotalImages(tool, values, images)).toBe(30);
  expect(schemaMissingSteps(tool, images, values)).toEqual([]);
  values[OUTPUT_KEYS.count] = '6';
  expect(schemaMissingSteps(tool, images, values)).toEqual(['单次最多生成 30 张，请减少模特图、场景图或生成张数']);
});
