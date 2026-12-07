import { plainToInstance } from 'class-transformer';
import type { ValidationError } from 'class-validator';
import { validate } from 'class-validator';
import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { SmsSendDto } from '../auth/dto/sms-send.dto';
import { firstValidationMessage } from './app-validation.pipe';

describe('firstValidationMessage', () => {
  it('优先返回第一层字段的约束消息', () => {
    const errors = [
      {
        property: 'page',
        constraints: { isInt: '页码必须是整数' },
      },
    ] as ValidationError[];

    expect(firstValidationMessage(errors)).toBe('页码必须是整数');
  });

  it('递归返回嵌套字段的约束消息', () => {
    const errors = [
      {
        property: 'filter',
        children: [
          {
            property: 'status',
            constraints: { isEnum: '状态不合法' },
          },
        ],
      },
    ] as ValidationError[];

    expect(firstValidationMessage(errors)).toBe('状态不合法');
  });

  it('没有约束消息时返回稳定兜底文案', () => {
    expect(firstValidationMessage([])).toBe('参数校验失败');
  });

  /*
   * 同一字段多条约束同时失败：缺值 / 类型错误比长度更贴近用户要修的点。
   *
   * class-validator 把失败约束写进 `constraints` 对象，键顺序随校验执行顺序
   * 变化；按对象键顺序取第一条会得到「昵称最多 20 个字符」这类与空值无关的
   * 提示。缺昵称时必须返回 `isNotEmpty` 的文案。
   */
  it('同一字段 isNotEmpty 与 maxLength 同时失败时取 isNotEmpty 的消息', () => {
    const errors = [
      {
        property: 'name',
        constraints: {
          maxLength: '昵称最多 20 个字符',
          isNotEmpty: '请输入昵称',
        },
      },
    ] as ValidationError[];

    expect(firstValidationMessage(errors)).toBe('请输入昵称');
  });

  it('只有长度约束失败时仍返回长度消息', () => {
    const errors = [
      {
        property: 'name',
        constraints: { maxLength: '昵称最多 20 个字符' },
      },
    ] as ValidationError[];

    expect(firstValidationMessage(errors)).toBe('昵称最多 20 个字符');
  });

  it('未登记优先级的约束按键顺序兜底', () => {
    const errors = [
      {
        property: 'email',
        constraints: { isEmail: '邮箱格式不正确', isLowercase: '邮箱必须小写' },
      },
    ] as ValidationError[];

    expect(firstValidationMessage(errors)).toBe('邮箱格式不正确');
  });

  /*
   * 管道级回归：缺值的字段同时触发 `isString` 与 `matches` / 长度约束时，
   * 必须返回 DTO 上的中文 message，而不是 class-validator 的英文默认文案。
   *
   * 一旦有人把 `isString` / `matches` 重新放进优先级表，这里会先红：
   * `phone` 缺值会变成 `phone must be a string`，随后经
   * `frontend/src/lib/api.ts` 原样进用户 toast。
   */
  it('真实 DTO 缺字段时不返回英文默认文案', async () => {
    const dto = plainToInstance(SmsSendDto, {});
    const message = firstValidationMessage(await validate(dto));

    expect(message).not.toContain('must be a');
    expect(message).toBe('手机号格式不正确');
  });

  it('真实 DTO 缺 purpose 时返回用途的中文文案', async () => {
    const dto = plainToInstance(SmsSendDto, { phone: '13800138000' });
    const message = firstValidationMessage(await validate(dto));

    expect(message).not.toContain('must be a');
    expect(message).toBe('不支持的验证码用途');
  });
});
