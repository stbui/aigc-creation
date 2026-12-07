import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

/**
 * 中国大陆手机号（含可选 +86 前缀，允许空格与短横线）。
 * 归一化在 `phone.ts` 里完成，这里只拦明显不合法的输入。
 */
const PHONE_PATTERN = /^(\+?86[\s-]?)?1[3-9]\d{9}$/;

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  /**
   * 邮箱归属验证码（`POST /auth/email/send`）。
   *
   * DTO 层先保留可选，由 AuthService 依据运行环境强制校验。这样可以仅在
   * `NODE_ENV=test` 且显式打开测试旁路时跳过，生产环境永远无法因漏配环境
   * 变量而绕过邮箱验证。
   */
  @IsOptional()
  @IsString()
  @MaxLength(6)
  emailCode?: string;

  /**
   * 昵称 —— **必填**。
   *
   * 前端注册表单此前把该字段设为 hidden 却仍在提交 undefined, 导致注册必然
   * 卡在校验 ("name must be a string")。修法是把字段还给用户, 而不是把
   * 后端改成选填: 昵称会出现在作品、邀请、订单等所有用户可见的位置,
   * 缺省用邮箱前缀拼出来的名字既难看又可能撞车。
   *
   * 缺值时会同时触发 `@IsNotEmpty` 与 `@MaxLength`（class-validator 的
   * `maxLength` 收到 undefined 同样判失败）。最终返回哪条由 `AppValidationPipe`
   * 的语义优先级决定：缺值 / 类型错误排在长度之前，因此没填昵称时用户看到的
   * 是「请输入昵称」，超长时才是长度提示。纯空白字符串由 AuthService 的 trim 拦截。
   */
  @IsNotEmpty({ message: '请输入昵称' })
  @MaxLength(20, { message: '昵称最多 20 个字符' })
  name: string;

  /**
   * 可选手机号。
   *
   * 填了就必须同时给 `smsCode` —— 否则任何人可以把别人的号码绑到自己账号上，
   * 之后该号码的持有者用短信登录会进到一个陌生的空账号里。
   */
  @IsOptional()
  @Matches(PHONE_PATTERN, { message: '手机号格式不正确' })
  phone?: string;

  /** 短信验证码（`POST /auth/sms/send`，purpose=verify） */
  @IsOptional()
  @IsString()
  @MaxLength(6)
  smsCode?: string;

}
