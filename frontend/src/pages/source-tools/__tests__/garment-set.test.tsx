import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AuthProvider } from '../../../context/AuthContext';
import { RealTryon } from '../RealTryon';
import { SCHEMA_TOOL_MAP } from '../tool-schema';
import { createSchemaValues, OUTPUT_KEYS, schemaMissingSteps, schemaTotalImages } from '../schema-logic';

const tool = SCHEMA_TOOL_MAP['garment-set'];

function openTool() {
  render(<AuthProvider><RealTryon tool={tool} /></AuthProvider>);
}

it('服饰图不倍增张数，单张模特可替换，智能选择清空角度', () => {
  openTool();
  const [clothes, model] = tool.uploads;
  for (const sample of clothes.samples.slice(0, 2)) fireEvent.click(screen.getByTitle(sample.url));
  expect(screen.getByRole('button', { name: /开始生成/ })).toBeDisabled();
  for (const sample of model.samples.slice(0, 2)) fireEvent.click(screen.getByTitle(sample.url));
  expect(screen.getByTitle(model.samples[0].url)).toHaveAttribute('aria-pressed', 'false');
  for (const name of ['正面', '背面']) fireEvent.click(screen.getByRole('button', { name }));
  expect(screen.getByRole('button', { name: /开始生成 2 张.*6 点数/ })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: '智能选择' }));
  expect(screen.getByRole('button', { name: /开始生成 1 张/ })).toBeEnabled();
});

it('抽屉关闭丢弃草稿，语言仅联动默认地区和平台', async () => {
  openTool();
  const entry = screen.getByRole('button', { name: /默认中国人/ });
  fireEvent.click(entry);
  const drawer = within(await screen.findByRole('dialog'));
  fireEvent.click(drawer.getByText('日语'));
  expect(drawer.getByText('日本')).toHaveAttribute('aria-pressed', 'true');
  expect(drawer.getByText('乐天')).toHaveAttribute('aria-pressed', 'true');
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(entry).toHaveTextContent('简体中文');
  fireEvent.click(entry);
  const reopened = within(await screen.findByRole('dialog'));
  fireEvent.click(reopened.getByText('英国'));
  fireEvent.click(reopened.getByText('英语'));
  fireEvent.click(reopened.getByText('确定'));
  expect(entry).toHaveTextContent('英国 · 英语 · 亚马逊');
});

it('允许 30 张并拒绝超出上限的角度组合', () => {
  const values = createSchemaValues(tool);
  const images = { u1: [{ id: '1', ...tool.uploads[0].samples[0] }], u2: [{ id: '2', ...tool.uploads[1].samples[0] }] };
  values['garmentset-f0'] = ['正面', '背面', '仰视30度', '俯视30度', '正侧面'];
  values[OUTPUT_KEYS.count] = '6';
  expect(schemaTotalImages(tool, values, images)).toBe(30);
  expect(schemaMissingSteps(tool, images, values)).toEqual([]);
  values[OUTPUT_KEYS.count] = '8';
  expect(schemaMissingSteps(tool, images, values)).toEqual(['单次最多生成 30 张，请减少拍摄角度或生成张数']);
});
