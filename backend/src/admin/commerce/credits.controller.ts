import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { memoryStorage } from 'multer';
import { AdminUser, RequireAllPermissions, RequirePermission } from '../admin.decorator';
import { AppError } from '../../common/app.exception';
import { PERMISSIONS } from '../permissions';
import { sendCsv } from '../../common/csv-response';
import { CreditService } from '../../credits/credit.service';
import { AdminCommerceCreditService } from './credit-admin.service';
import {
  AdjustCreditDto,
  AdminCreditLedgerQueryDto,
  AdminCreditListQueryDto,
  BatchAdjustDto,
  CreditAuditQueryDto,
  CreditImportDto,
  CreditLotsQueryDto,
} from '../dto/commerce.dto';

/**
 * 交易后台 · 积分 (B-49~B-52)。
 *
 * 权限点分离: credit.read / credit.adjust。CSV 导入走 credit.adjust ——
 * 这不是"导入一批数据"，这是给钱，权限应当跟着动作走。
 */
@Controller('admin')
export class AdminCommerceCreditsController {
  constructor(
    private readonly creditAdmin: AdminCommerceCreditService,
    private readonly credit: CreditService,
  ) {}

  // ── 积分 (B-49~B-52) ────────────────────────────────────────────

  /** 用户积分总览 (B-49) */
  @Get("credits")
  @RequirePermission(PERMISSIONS.creditRead)
  credits(@Query() query: AdminCreditListQueryDto) {
    return this.creditAdmin.listCredits({
      userId: query.userId,
      email: query.email,
      from: query.from,
      to: query.to,
      status: query.status,
      page: query.page,
      pageSize: query.pageSize,
    });
  }

  /** 积分总览导出 (CSV)。同订单导出：必须直接写文件流，不能走统一信封 */
  @Get("credits/export")
  @RequireAllPermissions(PERMISSIONS.creditRead, PERMISSIONS.dataExport)
  async exportCredits(@Res() res: Response, @Query() query: AdminCreditListQueryDto) {
    const csv = await this.creditAdmin.exportCredits({
      userId: query.userId,
      email: query.email,
    });
    sendCsv(res, "credits", csv);
  }

  /**
   * 账实核对：比对「账户可用」与「Σ 批次剩余」。
   *
   * 冻结量不参与等式 —— 预留是「可用 -X、冻结 +X，同时批次 -X」，
   * 已冻结部分在预留时就离开了批次。
   *
   * 只读，不修数。积分体系有两条必须相等的余额（账户权威 / 批次权威），
   * 任何一处绕过钱包直接改批次都会让等式破裂，而破裂后**所有扣费都会失败**。
   * 此前只在注释里承诺「每日对账」，实际没有检测入口。
   */
  @Get("credits/audit")
  @RequirePermission(PERMISSIONS.creditRead)
  auditCredits(@Query() query: CreditAuditQueryDto) {
    return this.credit.auditConsistency(query.limit ?? 500);
  }

  /** 某用户的批次明细 (B-50) */
  @Get("credits/:userId/lots")
  @RequirePermission(PERMISSIONS.creditRead)
  lots(@Param("userId") userId: string, @Query() query: CreditLotsQueryDto) {
    return this.creditAdmin.creditLots(userId, { from: query.from, to: query.to });
  }

  /** 某用户的流水 (B-51), 可按类型与时间过滤 */
  @Get("credits/:userId/ledger")
  @RequirePermission(PERMISSIONS.creditRead)
  ledger(@Param("userId") userId: string, @Query() query: AdminCreditLedgerQueryDto) {
    return this.creditAdmin.creditLedger(userId, {
      type: query.type,
      businessType: query.businessType,
      from: query.from,
      to: query.to,
      limit: query.limit,
    });
  }

  /** 人工增减积分 (B-52)。备注可选，操作人随积分流水保存。 */
  @Post("credits/adjust")
  @RequirePermission(PERMISSIONS.creditAdjust)
  adjust(@Body() dto: AdjustCreditDto, @AdminUser() actor: AdminUser) {
    return this.credit.adminAdjust({
      userId: dto.userId,
      delta: dto.delta,
      reason: dto.reason,
      operatorId: actor.id,
      validDays: dto.validDays,
      idempotencyKey: dto.idempotencyKey,
    });
  }

  /**
   * 批量调整积分。逐条独立执行并回传每条结果。
   *
   * 幂等键按「操作人 + 批次号」生成，由前端在打开抽屉时生成并随提交带上：
   * 超时重试不会二次发放。缺省时服务端生成一次性键（此时重试无保护，
   * 前端不传即等于放弃该保护）。
   */
  @Post("credits/batch-adjust")
  @RequirePermission(PERMISSIONS.creditAdjust)
  batchAdjust(@Body() dto: BatchAdjustDto, @AdminUser() actor: AdminUser) {
    return this.creditAdmin.batchAdjust(dto.items, {
      operatorId: actor.id,
      validDays: dto.validDays,
      reason: dto.reason,
      idempotencyKey: dto.idempotencyKey,
    });
  }

  /**
   * 积分 CSV 导入（B7）。
   *
   * 列格式：`email,delta[,reason]`，首行可选表头（`email` / `邮箱`）。
   * 用邮箱定位用户而不是用户 id —— 运营手里的表格从来只有邮箱。
   *
   * 为什么走 `credit.adjust` 而不是通用数据工具权限：这不是"导入一批数据"，
   * 这是**给钱**。CSV 只是输入格式，权限应当跟着动作走，否则没有
   * `credit.adjust` 的角色就能靠导入绕过积分权限。
   *
   * `delta` 为负即扣减，与人工调整同一套规则（余额不足整条失败，
   * 失败原因原样回传，不写成通用文案）。
   */
  @Post("credits/import")
  @RequirePermission(PERMISSIONS.creditAdjust)
  @UseInterceptors(
    FileInterceptor("file", {
      storage: memoryStorage(),
      // 2MB ≈ 数万行，足够运营的一次活动补发；再大应拆批
      limits: { fileSize: 2 * 1024 * 1024 },
    }),
  )
  async importCredits(
    @UploadedFile()
    file: Express.Multer.File | undefined,
    @Body() dto: CreditImportDto,
    @AdminUser() actor: AdminUser,
  ) {
    if (!file?.buffer?.length) {
      throw new AppError(40001, "请上传 CSV 文件（字段名 file）", 400);
    }
    return this.creditAdmin.importCreditsCsv(file.buffer.toString("utf8"), {
      validDays: dto.validDays,
      operatorId: actor.id,
      importKey: dto.importKey,
    });
  }
}
