/**
 * 渠道与渠道模型的后台入参 DTO。
 *
 * 入参只做「形状」校验收口到 service：白名单已经打开了 whitelist，
 * 因此嵌套字段（能力合同、价格档、请求头）必须显式声明为可透传，
 * 具体语义校验由 ChannelService / ChannelModelService 完成。
 */

import {
  Allow,
  IsArray,
  IsBoolean,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
} from "class-validator";
import { Type } from "class-transformer";
import {
  MAX_CHANNEL_CONCURRENCY,
  MAX_SORT_ORDER,
  MIN_CHANNEL_CONCURRENCY,
} from "../channel.types";

/** 渠道创建 / 更新入参 */
export class ChannelWriteBodyDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsInt() @Min(0) @Max(MAX_SORT_ORDER) sortOrder?: number | null;
  @IsOptional() @IsString() baseUrl?: string;
  @IsOptional() @IsString() apiKey?: string;
  @IsOptional() @IsString() secretKey?: string;
  @IsOptional()
  @IsInt()
  @Min(MIN_CHANNEL_CONCURRENCY)
  @Max(MAX_CHANNEL_CONCURRENCY)
  concurrencyLimit?: number | null;
  @IsOptional() @IsBoolean() useGlobalConcurrency?: boolean | null;
  @IsOptional() @IsArray() @IsString({ each: true }) models?: string[] | null;
  @IsOptional() @Allow() headers?: unknown;
  @IsOptional() @IsBoolean() enabled?: boolean | null;
  @IsOptional() @IsString() proxyUrl?: string | null;
  /** 默认商品配置：类型 / 接入方式 / 计费与售价 */
  @IsOptional() @Allow() defaultModel?: unknown;
}

/** 渠道模型创建 / 更新入参 */
export class ChannelModelWriteBodyDto {
  @IsOptional() @IsString() modelKey?: string;
  @IsOptional() @IsString() modelGroupKey?: string;
  @IsOptional() @IsString() providerModelKey?: string;
  @IsOptional() @IsString() displayName?: string;
  @IsOptional() @IsString() channelLabel?: string;
  @IsOptional() @Allow() tags?: unknown;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() icon?: string;
  @IsOptional() @IsString() capability?: string;
  @IsOptional() @IsString() protocol?: string;
  @IsOptional() @IsString() billingMode?: string;
  @IsOptional() @Allow() unitPriceMicrocredits?: number | string;
  @IsOptional() @Allow() inputTokenPriceMicrocredits?: number | string;
  @IsOptional() @Allow() outputTokenPriceMicrocredits?: number | string;
  @IsOptional() @Allow() cachedTokenPriceMicrocredits?: number | string;
  @IsOptional() @IsBoolean() priceConfigured?: boolean;
  @IsOptional() @IsString() priceCurrency?: string | null;
  @IsOptional() @IsBoolean() enabled?: boolean | null;
  @IsOptional() @Allow() capabilityConfig?: unknown;
  @IsOptional() @IsArray() priceTiers?: unknown[];
}

/** 渠道模型连通性测试入参（可带未保存的表单草稿） */
export class ChannelModelTestBodyDto {
  /** 已保存模型 id；给出时未填字段以库内配置为准 */
  @IsOptional() @IsString() modelId?: string;
  @IsOptional() @IsString() modelKey?: string;
  @IsOptional() @IsString() modelGroupKey?: string;
  @IsOptional() @IsString() providerModelKey?: string;
  @IsOptional() @IsString() capability?: string;
  @IsOptional() @IsString() protocol?: string;
  @IsOptional() @Allow() capabilityConfig?: unknown;
  /** 异步协议是否等待结果；默认 true */
  @IsOptional() @IsBoolean() waitForResult?: boolean;
  @IsOptional() @IsInt() @Min(1000) @Max(10 * 60 * 1000) timeoutMs?: number;
}

/** 上游目录导入入参：只导入管理员明确勾选的模型 */
export class ChannelModelImportBodyDto {
  @IsArray() @IsString({ each: true }) models!: string[];
  /** 本次导入统一配置；省略 = 使用供应商默认配置 */
  @IsOptional() @Allow() config?: unknown;
  /** 商品键 → 能力 id 列表；给出时导入后立即写入能力绑定 */
  @IsOptional() @IsObject() @Allow() capabilitiesByModel?: Record<string, string[]>;
}

export class ChannelEnabledBodyDto {
  @IsBoolean() enabled!: boolean;
}

export class ChannelSortBodyDto {
  @IsInt() @Min(0) @Max(MAX_SORT_ORDER) sortOrder!: number;
}

export class ChannelBatchDeleteBodyDto {
  /**
   * 待删除的渠道模型 id 列表。
   *
   * 兼容两个字段名：`ids`（本仓）与 `modelIds`（参考实现 open-ai-canvas）。
   * 两个都缺才报错 —— 迁移过来的脚本按 `modelIds` 提交不该被 400 挡下。
   */
  @IsOptional() @IsArray() @IsString({ each: true }) ids?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) modelIds?: string[];

  /** 归一化后的 id 列表（两个别名取并集去重） */
  targets(): string[] {
    return [
      ...new Set(
        [...(this.ids ?? []), ...(this.modelIds ?? [])]
          .map((v) => String(v ?? "").trim())
          .filter((v) => v !== ""),
      ),
    ];
  }
}

/** 批量调价入参；嵌套结构由 `ChannelModelService.repriceMany` 逐项校验 */
export class ChannelModelRepriceBodyDto {
  @IsArray() models!: unknown[];
}

export class ChannelOrderBodyDto {
  @IsArray() @IsString({ each: true }) ids!: string[];
  @IsArray() @IsString({ each: true }) expectedIds!: string[];
}

export class ChannelExportBodyDto {
  @IsOptional() @IsArray() @IsString({ each: true }) ids?: string[];
}

/** 渠道列表查询。page/limit 在 DTO 层数字化, service 仍保留白名单兜底 */
export class ChannelListQueryDto {
  @IsOptional() @IsString() keyword?: string;
  @IsOptional() @IsString() status?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "page 必须是整数" })
  @Min(1, { message: "page 最小为 1" })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "limit 必须是整数" })
  @Min(1, { message: "limit 最小为 1" })
  @Max(100, { message: "limit 最大为 100" })
  limit?: number;
}

/** 导入文件即导出文件本身 */
export class ChannelImportBodyDto {
  @IsOptional() @IsString() format?: string;
  @IsOptional() @IsInt() version?: number;
  @IsOptional() @IsArray() channels?: unknown[];
  @IsOptional() @IsObject() @Allow() exportedAt?: unknown;
}
