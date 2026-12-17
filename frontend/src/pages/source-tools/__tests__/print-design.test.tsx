import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SchemaFieldControl } from '../SchemaFieldControl';
import { allSchemaFields, createSchemaValues, schemaMissingSteps } from '../schema-logic';
import { SCHEMA_TOOL_MAP } from '../tool-schema';

const tool = SCHEMA_TOOL_MAP['print-design'];

it('只需填写设计描述，题材和承印品类可留空', () => {
  const values = createSchemaValues(tool);
  expect(schemaMissingSteps(tool, {}, values)).toEqual(['请填写设计描述']);
  values['printdesign-f0'] = '海浪与日落';
  expect(schemaMissingSteps(tool, {}, values)).toEqual([]);
});

it.each([
  ['灵感题材', 8],
  ['承印品类', 12],
] as const)('%s 提供大图入口和重复点击取消', (label, count) => {
  const field = allSchemaFields(tool).find(item => item.label === label)!;
  const selected = field.options![0].label;
  const onChange = vi.fn();
  const values = { ...createSchemaValues(tool), [field.id]: selected };
  render(<SchemaFieldControl tool={tool} field={field} values={values} value={selected}
    hasImages={false} onChange={onChange} />);
  expect(screen.getAllByTitle('查看大图')).toHaveLength(count);
  fireEvent.click(screen.getByRole('button', { pressed: true }));
  expect(onChange).toHaveBeenCalledWith('');
});
