import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

/** 上下线入参。下架时 reason 必填（service 侧校验，这里只限长度） */
export class CapabilityToggleDto {
  @IsBoolean() enabled!: boolean;
  @IsOptional() @IsString() @MaxLength(200) reason?: string;
}
