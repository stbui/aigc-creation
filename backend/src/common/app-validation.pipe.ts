import { Injectable, ValidationPipe } from '@nestjs/common';
import type { ValidationError } from 'class-validator';
import { AppError } from './app.exception';

/**
 * 同一字段多条约束同时失败时的取值优先级。
 *
 * class-validator 把失败约束写进 `constraints` 对象，键顺序**取决于校验执行
 * 顺序**，同一处改个装饰器顺序或升级版本就可能换一条文案。缺值 / 类型错误比
 * 长度更贴近用户要修的点：昵称没填时应当提示「请输入昵称」，而不是
 * 「昵称最多 20 个字符」——后者对空值毫无指导意义。
 *
 * 数组里没有登记的约束（如 `isEnum` / `isInt` / `isEmail`）落到最后的任意键。
 */
const CONSTRAINT_MESSAGE_PRIORITY = [
  'isNotEmpty',
  'isDefined',
  'isString',
  'isNumber',
  'isBoolean',
  'isArray',
  'maxLength',
  'minLength',
  'matches',
  'isIn',
] as const;

/** 按优先级取该字段的一条约束文案；没有命中优先级表时回落到键顺序第一条。 */
function pickConstraintMessage(
  constraints: Record<string, string> | undefined,
): string | undefined {
  if (!constraints) return undefined;
  for (const name of CONSTRAINT_MESSAGE_PRIORITY) {
    if (constraints[name]) return constraints[name];
  }
  return Object.values(constraints).find((message) => Boolean(message));
}

/**
 * 返回用户可读的第一条校验消息。
 *
 * class-validator 的嵌套错误保留在 children 中，DTO 上的字段名和内部类型不应
 * 直接进入响应文案。异常工厂只取约束中的中文消息，找不到时使用稳定兜底文案。
 */
function firstConstraintMessage(errors: readonly ValidationError[]): string | undefined {
  for (const error of errors) {
    const message = pickConstraintMessage(error.constraints as Record<string, string> | undefined);
    if (message) return message;

    if (error.children?.length) {
      const nested = firstConstraintMessage(error.children);
      if (nested) return nested;
    }
  }
  return undefined;
}

export function firstValidationMessage(errors: readonly ValidationError[]): string {
  return firstConstraintMessage(errors) ?? '参数校验失败';
}

/** 应用级 DTO 校验管道；通过 AppModule 的 APP_PIPE 注册。 */
@Injectable()
export class AppValidationPipe extends ValidationPipe {
  constructor() {
    super({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
      exceptionFactory: (errors) => new AppError(40001, firstValidationMessage(errors), 400),
    });
  }
}
