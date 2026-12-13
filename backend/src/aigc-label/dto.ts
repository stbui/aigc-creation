import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import { AIGC_LABEL_POSITIONS } from '../common/aigc-label.config';

/**
 * 角标样式入参。
 *
 * 范围校验与 `sanitizeAigcLabelSpec` 双重进行：DTO 负责「明显不合法就拒绝」，
 * sanitize 负责「存量 / 绕过前端的值夹紧到合法区间」。两者都要有 ——
 * 只有 sanitize 会让运营把 300 号字存进库、界面却显示 120，分不清哪个是真值。
 */
export class AigcLabelSpecDto {
  /** 是否在产出图上显示可见角标（默认开启）。关闭后仅写隐式标识 */
  @IsOptional() @IsBoolean() enabled?: boolean;

  @IsString() @MaxLength(20) text!: string;
  @IsString() @MaxLength(120) fontFamily!: string;
  @IsInt() @Min(12) @Max(120) fontSize!: number;
  @IsInt() @Min(100) @Max(900) fontWeight!: number;
  @IsInt() @Min(0) @Max(20) letterSpacing!: number;

  @Matches(/^#[0-9a-fA-F]{6}$/, { message: '文字颜色必须是 #rrggbb' })
  textColor!: string;
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: '底色必须是 #rrggbb' })
  backgroundColor!: string;
  @IsInt() @Min(0) @Max(100) backgroundOpacity!: number;

  @IsInt() @Min(0) @Max(120) radius!: number;
  @IsInt() @Min(0) @Max(160) paddingX!: number;
  /** 空串 = 不画圆点 */
  @IsOptional()
  @Matches(/^(#[0-9a-fA-F]{6})?$/, { message: '圆点颜色必须是 #rrggbb 或留空' })
  dotColor?: string;

  @IsIn(AIGC_LABEL_POSITIONS) position!: (typeof AIGC_LABEL_POSITIONS)[number];

  @IsInt() @Min(4) @Max(60) scalePercent!: number;
  @IsInt() @Min(16) @Max(2048) minWidthPx!: number;
  @IsInt() @Min(16) @Max(4096) maxWidthPx!: number;
  @IsNumber() @Min(0) @Max(10) marginPercent!: number;
  /** 下限 20：低于此值角标在浅色图上几乎不可见，等于没有显式标识 */
  @IsInt() @Min(20) @Max(100) opacity!: number;
}

export class UpdateAigcLabelDto {
  @IsObject()
  @ValidateNested()
  @Type(() => AigcLabelSpecDto)
  spec!: AigcLabelSpecDto;

  /**
   * 后台页面用 Canvas 渲染的角标 PNG（base64）。
   *
   * 不传 = 沿用已保存的位图（若文案/字体也改了，该位图会被标记为过期）。
   */
  @IsOptional() @IsString() @MaxLength(800_000) badgePngBase64?: string;
}
