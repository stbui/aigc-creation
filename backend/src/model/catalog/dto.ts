/**
 * 目录端点共用 DTO。
 *
 * 从 models.controller 移入: 规范禁止从另一个 controller 文件导入 DTO,
 * ChannelModelQuoteBodyDto (model-catalog) 继承本类, 必须有中立的归属。
 */
import {
  Allow,
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import type { BindingInput, PricingInput } from './capability-model.admin.service';

/** 模型意图入参：能力 + 可选的参考素材数量与模型参数 */
export class ModelIntentBodyDto {
  @IsOptional() @IsString() capability?: string;
  @IsOptional() @IsString() modelKey?: string;
  @IsOptional() @IsString() operation?: string;
  @IsOptional() @Allow() inputs?: unknown;
  @IsOptional() @Allow() options?: unknown;
}

/**
 * 渠道模型报价入参：渠道 + 模型标识 + 意图。
 *
 * ⚠ 意图既接受**平铺**字段（`capability` / `operation` / …，本仓原口径），
 * 也接受**嵌套** `intent` 对象（参考实现 open-ai-canvas 的
 * `{ channelId, modelKey, intent: {...} }`）。两种都归一到同一份意图，
 * 迁移过来的客户端不会被 400 挡下。
 */
export class ChannelModelQuoteBodyDto extends ModelIntentBodyDto {
  @IsString() channelId: string;
  @IsString() modelKey: string;
  /** 嵌套意图（参考实现口径）；与平铺字段合并，平铺优先 */
  intent?: ModelIntentBodyDto;
}

/** 整组替换能力的候选模型绑定 */
export class ReplaceBindingsDto {
  @IsArray()
  bindings!: BindingInput[];

  @IsOptional() @IsString() reason?: string;
}

/** 能力售价入参 */
export class CapabilityPricingDto implements PricingInput {
  @IsOptional() @IsString() billingMode?: string;
  @IsOptional() @IsNumber() unitPriceMicrocredits?: number | string;
  @IsOptional() @IsNumber() inputTokenPriceMicrocredits?: number | string;
  @IsOptional() @IsNumber() outputTokenPriceMicrocredits?: number | string;
  @IsOptional() @IsNumber() cachedTokenPriceMicrocredits?: number | string;
}

/** 选路模拟入参 */
export class SimulateDto {
  @IsOptional() @IsString() modelKey?: string;
  @IsOptional() @Allow() inputs?: unknown;
  @IsOptional() @Allow() options?: unknown;
}

/** 商品发布到能力的入参 */
export class PublishDto {
  @IsArray() capabilities!: string[];
  @IsOptional() @IsString() reason?: string;
}

/** 单条绑定项（与 service 的 BindingInput 对齐） */
export class BindingItemDto implements BindingInput {
  @IsString() channelModelId!: string;
  @IsOptional() @IsBoolean() enabled?: boolean;
  @IsOptional() @IsNumber() priority?: number;
  @IsOptional() @IsNumber() weight?: number;
}
