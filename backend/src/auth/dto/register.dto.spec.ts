import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { firstValidationMessage } from '../../common/app-validation.pipe';
import { RegisterDto } from './register.dto';

/**
 * 注册 DTO 的文案级契约。
 *
 * `name` 同时挂了 `@IsNotEmpty` 与 `@MaxLength`：缺值时两条会同时失败，最终
 * 返回哪条取决于校验管道按什么顺序取 `constraints`。用户没填昵称时要看到
 * 「请输入昵称」，超长时才该看到长度提示 —— 这里从 DTO 到文案整条链路锁住它。
 */
const BASE = {
  email: 'new-user@example.com',
  password: 'secret123',
};

async function validateInput(input: Record<string, unknown>): Promise<string> {
  const dto = plainToInstance(RegisterDto, input);
  return firstValidationMessage(await validate(dto));
}

describe('RegisterDto 昵称校验文案', () => {
  it('缺 name 时提示「请输入昵称」', async () => {
    await expect(validateInput({ ...BASE })).resolves.toBe('请输入昵称');
  });

  it('name 超过 20 个字符时提示长度上限', async () => {
    await expect(validateInput({ ...BASE, name: '昵'.repeat(21) })).resolves.toBe(
      '昵称最多 20 个字符',
    );
  });

  it('合法昵称不产生校验错误', async () => {
    const dto = plainToInstance(RegisterDto, { ...BASE, name: '货觉用户' });
    await expect(validate(dto)).resolves.toHaveLength(0);
  });
});
