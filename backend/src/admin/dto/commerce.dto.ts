import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PageQueryDto } from '../../common/dto/page-query.dto';

/** 商品上/下架 */
export class ProductStatusDto {
  @IsIn(["active", "offline"]) status!: "active" | "offline";
}

/** 新建商品 */
export class ProductCreateDto {
  /** SKU 一经创建不可改 —— 历史订单与外部对账都靠它认商品 */
  @IsString() @MaxLength(40) sku!: string;
  @IsString() @MaxLength(80) name!: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsOptional() @IsString() @MaxLength(20) type?: string;
  /** 整数分。0 = 免费发放 */
  @IsInt() @Min(0) priceCents!: number;
  @IsOptional() @IsInt() @Min(0) originalPriceCents?: number;
  /** 购买赠送的积分数 */
  @IsInt() @Min(0) credits!: number;
  /** 积分有效期天数, 0 = 永久 */
  @IsOptional() @IsInt() @Min(0) creditsValidDays?: number;
  @IsOptional() @IsIn(["immediate", "manual"]) grantType?:
    "immediate" | "manual";
  @IsOptional() @IsIn(["active", "offline"]) status?: "active" | "offline";
  @IsOptional() @IsInt() sortOrder?: number;
  /** 收款币种。USD 商品只有存在可用美元渠道时才允许上架 */
  @IsOptional() @IsIn(["CNY", "USD"]) currency?: "CNY" | "USD";
  /** 上架策略：不限量 / 周期限购 / 库存 / 限时 */
  @IsOptional()
  @IsIn(["unlimited", "periodic", "inventory", "timed"])
  saleStrategy?: "unlimited" | "periodic" | "inventory" | "timed";
  @IsOptional() @IsInt() @Min(1) @Max(365) periodDays?: number;
  @IsOptional() @IsInt() @Min(1) @Max(999) periodPurchaseLimit?: number;
  @IsOptional() @IsInt() @Min(1) @Max(1_000_000) stockTotal?: number;
  /** 限时售卖窗口；接受 yyyy-mm-dd / yyyy-mm-ddTHH:mm */
  @IsOptional() @IsString() saleStartAt?: string | null;
  @IsOptional() @IsString() saleEndAt?: string | null;
}

/** 修改商品。sku 不可改, 故不在此列 */
export class ProductUpdateDto {
  @IsOptional() @IsString() @MaxLength(80) name?: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsOptional() @IsInt() @Min(0) priceCents?: number;
  @IsOptional() @IsInt() @Min(0) originalPriceCents?: number;
  @IsOptional() @IsInt() @Min(0) credits?: number;
  @IsOptional() @IsInt() @Min(0) creditsValidDays?: number;
  @IsOptional() @IsIn(["immediate", "manual"]) grantType?:
    "immediate" | "manual";
  @IsOptional() @IsIn(["active", "offline"]) status?: "active" | "offline";
  @IsOptional() @IsInt() sortOrder?: number;
  @IsOptional() @IsIn(["CNY", "USD"]) currency?: "CNY" | "USD";
  @IsOptional()
  @IsIn(["unlimited", "periodic", "inventory", "timed"])
  saleStrategy?: "unlimited" | "periodic" | "inventory" | "timed";
  @IsOptional() @IsInt() @Min(1) @Max(365) periodDays?: number;
  @IsOptional() @IsInt() @Min(1) @Max(999) periodPurchaseLimit?: number;
  @IsOptional() @IsInt() @Min(1) @Max(1_000_000) stockTotal?: number;
  @IsOptional() @IsString() saleStartAt?: string | null;
  @IsOptional() @IsString() saleEndAt?: string | null;
}

/** 退款 */
export class RefundDto {
  @IsInt() @Min(1) amountCents!: number;
  /** 退款原因。强制填写 */
  @IsString() @MaxLength(200) reason!: string;
}

/**
 * 手工核销。
 *
 * `note` 是「为什么这笔钱算是收到了」的依据（线下转账凭证号、渠道商户后台
 * 查到的交易号等）。接口保持可选以兼容脚本调用；后台界面强制填写 —— 人工
 * 入账没有渠道报文，这段文字是事后唯一的凭据。
 */
export class MarkPaidDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;
}

/** 异步退款人工核销：必须先到渠道商户后台核实最终结果 */
export class RefundConfirmDto {
  @IsIn(["succeeded", "failed"])
  outcome!: "succeeded" | "failed";

  @IsOptional()
  @IsString()
  @MaxLength(120)
  providerRefundId?: string;

  @IsString()
  @IsNotEmpty({ message: "请填写人工核销依据" })
  @MaxLength(300)
  reason!: string;
}

/**
 * 人工调整积分 (B-52)。
 *
 * 字段名用 **delta** 而非 amount —— delta 明确表达「有正负的变动量」,
 * amount 会被误解为「金额」或「绝对值」, 后者会让"扣减"无法表达。
 *
 * `reason` 可选：有具体业务依据时写入流水备注；未填写时由系统按增减方向
 * 生成稳定说明；操作人与目标用户随积分流水保存。
 */
export class AdjustCreditDto {
  @IsString() userId!: string;
  /** 正数为增加, 负数为扣减, 不能为 0 */
  @IsInt() delta!: number;
  /** 调整备注。写入积分流水；留空时由服务端生成系统说明 */
  @IsOptional() @IsString() @MaxLength(200) reason?: string;
  @IsOptional() @IsInt() @Min(0) validDays?: number;
  /** 幂等键：同一次调整的重试必须复用，避免超时后重复加减积分 */
  @IsOptional() @IsString() @MaxLength(80) idempotencyKey?: string;
}

/**
 * 批量调整积分。
 *
 * 上限 100 条: 再大应走导入任务, 而不是一个可能超时 30s 的同步请求。
 *
 * `reason` 整批共用；逐条可再带 `reason` 覆盖（批量里往往有个别「特殊补偿」）。
 */
export class BatchAdjustItemDto {
  @IsString() userId!: string;
  @IsInt() delta!: number;
  @IsOptional() @IsString() @MaxLength(200) reason?: string;
}

export class BatchAdjustDto {
  @IsArray()
  @ArrayMaxSize(100, { message: "单次批量调整最多 100 条" })
  @ValidateNested({ each: true })
  @Type(() => BatchAdjustItemDto)
  items!: BatchAdjustItemDto[];

  /** 整批共用的调整备注（可选；单条可用自己的 reason 覆盖） */
  @IsOptional() @IsString() @MaxLength(200) reason?: string;

  /**
   * 幂等键（建议前端在打开抽屉时生成一次，重试时原样复用）。
   * 缺省时服务端按请求生成，此时重试无法防重。
   */
  @IsOptional() @IsString() @MaxLength(80) idempotencyKey?: string;

  @IsOptional() @IsInt() @Min(0) validDays?: number;
}

/** 批量核销订单。 */
export class OrderBatchDto {
  @IsArray()
  @ArrayMaxSize(100, { message: "单次批量最多 100 条" })
  @IsString({ each: true })
  ids!: string[];

  @IsIn(["mark_paid"], { message: "action 只能是 mark_paid" })
  action!: "mark_paid";
}

/** 积分 CSV 导入的整批默认值（multipart 文本字段） */
export class CreditImportDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  validDays?: number;

  /**
   * 幂等键。导入是 500 行级别的写操作，超时重试必须有防重手段：
   * 前端在选好文件后生成一次，重试时原样带上。
   */
  @IsOptional()
  @IsString()
  @MaxLength(80)
  importKey?: string;
}

/** 订单列表 / 导出查询。列表与导出共用筛选, 分页字段在导出时被忽略 */
export class AdminOrderListQueryDto extends PageQueryDto {
  @IsOptional() @IsString() status?: string;
  @IsOptional() @IsString() orderNo?: string;
  @IsOptional() @IsString() email?: string;
  @IsOptional() @IsString() channel?: string;
  @IsOptional() @IsString() refundState?: string;
  @IsOptional() @IsString() productId?: string;
  @IsOptional() @IsString() from?: string;
  @IsOptional() @IsString() to?: string;
  @IsOptional() @IsString() userId?: string;
}

/** 支付流水列表 / 导出查询 */
export class AdminPaymentListQueryDto extends PageQueryDto {
  @IsOptional() @IsString() status?: string;
  @IsOptional() @IsString() from?: string;
  @IsOptional() @IsString() to?: string;
}

/** 用户积分总览 / 导出查询 */
export class AdminCreditListQueryDto extends PageQueryDto {
  @IsOptional() @IsString() userId?: string;
  @IsOptional() @IsString() email?: string;
  @IsOptional() @IsString() from?: string;
  @IsOptional() @IsString() to?: string;
  /**
   * 账号状态口径。
   * - `normal`：未注销（active + disabled），运营日常操作的账号；
   * - `deleted`：已注销账号，只能物理清除，不再走软注销。
   * 缺省不过滤，保持旧行为。
   */
  @IsOptional() @IsIn(["normal", "deleted"]) status?: "normal" | "deleted";
}

/** 积分对账扫描条数。上限 5000 属对账场景的存量豁免 (远大于分页上限):
 *  逐批扫描全量账户才能发现等式破裂, 不是面向用户的分页列表 */
export class CreditAuditQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "limit 必须是整数" })
  @Min(1, { message: "limit 最小为 1" })
  @Max(5000, { message: "limit 最大为 5000" })
  limit?: number;
}

/** 积分流水查询。limit 上限 200 与 service 端收敛值一致 */
export class AdminCreditLedgerQueryDto {
  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsString()
  businessType?: string;

  @IsOptional()
  @IsString()
  from?: string;

  @IsOptional()
  @IsString()
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "limit 必须是整数" })
  @Min(1, { message: "limit 最小为 1" })
  @Max(200, { message: "limit 最大为 200" })
  limit?: number;
}

/** 积分批次明细查询 (时间范围) */
export class CreditLotsQueryDto {
  @IsOptional()
  @IsString()
  from?: string;

  @IsOptional()
  @IsString()
  to?: string;
}
