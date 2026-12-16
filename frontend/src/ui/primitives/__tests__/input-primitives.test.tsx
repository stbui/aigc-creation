import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Mail } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import { Form, FormControl, FormField, FormItem, FormLabel, useForm } from '../../index';
import { CharacterCountTextarea } from '../character-count-textarea';
import { IconInput } from '../icon-input';
import { TextInput } from '../text-input';

function IconInputHarness() {
  const form = useForm({ defaultValues: { email: '' } });
  return (
    <Form {...form}>
      <FormField
        control={form.control}
        name="email"
        render={({ field }) => (
          <FormItem>
            <FormLabel>邮箱</FormLabel>
            <FormControl>
              <IconInput {...field} icon={<Mail />} placeholder="账号（邮箱）" />
            </FormControl>
          </FormItem>
        )}
      />
    </Form>
  );
}

describe('输入语义组件', () => {
  it('IconInput 组合 shadcn InputGroup，并透传表单控件的无障碍属性', () => {
    render(<IconInputHarness />);
    const input = screen.getByLabelText('邮箱');

    expect(input).toHaveAttribute('data-slot', 'input-group-control');
    expect(input.closest('[data-slot="input-group"]')).not.toBeNull();
    expect(input).toHaveAttribute('id');
    expect(input.getAttribute('aria-describedby')).toBeTruthy();
  });

  it('CharacterCountTextarea 显示当前长度并把计数关联到输入框', () => {
    render(
      <CharacterCountTextarea
        aria-label="详细描述"
        value="abc"
        maxLength={10}
        onChange={() => undefined}
      />,
    );

    const textarea = screen.getByRole('textbox', { name: '详细描述' });
    const count = screen.getByText('3/10');

    expect(textarea).toHaveAttribute('data-slot', 'textarea');
    expect(textarea).toHaveAttribute('maxlength', '10');
    expect(count).toHaveAttribute('data-slot', 'field-description');
    expect(textarea.getAttribute('aria-describedby')).toContain(count.id);
  });

  it('TextInput 可按配置生成文本并显示可选字数统计', async () => {
    const onValueChange = vi.fn();
    const onGenerate = vi.fn().mockResolvedValue('AI 生成的商品描述');

    render(
      <TextInput
        aria-label="商品卖点"
        value=""
        maxLength={100}
        showCount
        onValueChange={onValueChange}
        aiWrite={{
          onGenerate,
          onBeforeReplace: vi.fn().mockResolvedValue(true),
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'AI 帮写' }));

    await waitFor(() => {
      expect(onValueChange).toHaveBeenCalledWith('AI 生成的商品描述');
    });
    expect(onGenerate).toHaveBeenCalledOnce();
    expect(screen.getByText('0/100')).toBeInTheDocument();
  });

  it('TextInput 词库选项追加到现有内容', () => {
    const onValueChange = vi.fn();

    render(
      <TextInput
        aria-label="额外描述"
        value="城市街头"
        onValueChange={onValueChange}
        vocabulary={{
          items: [{ label: '晴天', value: '晴天' }],
          separator: '，',
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '词库' }));
    fireEvent.click(screen.getByRole('button', { name: '晴天' }));

    expect(onValueChange).toHaveBeenCalledWith('城市街头，晴天');
  });
});
