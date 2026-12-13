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
import { memoryStorage } from 'multer';
import type { Response } from 'express';
import {
  AdminUser,
  RequireAllPermissions,
  RequirePermission,
  type AdminUser as AdminUserType,
} from '../admin.decorator';
import { PERMISSIONS } from '../permissions';
import { PaymentReconciliationService } from '../../payments/payment-reconciliation.service';
import { AppError } from '../../common/app.exception';
import { sendCsv } from '../../common/csv-response';
import {
  ReconciliationImportDto,
  ReconciliationItemsQueryDto,
  ReconciliationListQueryDto,
  ReconciliationRunDto,
} from '../dto/payment-admin.dto';

/**
 * 后台「支付对账」—— 执行、列表、明细、导入、导出。
 */
@Controller("admin/payments/reconciliations")
export class AdminPaymentReconciliationController {
  constructor(
    private readonly reconciliation: PaymentReconciliationService,
  ) {}

  @Post()
  @RequirePermission(PERMISSIONS.financeReconcile)
  async run(
    @Body() dto: ReconciliationRunDto,
    @AdminUser() admin: AdminUserType,
  ) {
    return this.reconciliation.run({
      providerId: dto.providerId,
      providerInstanceId: dto.providerInstanceId,
      billDate: dto.billDate,
      retryFailed: dto.retryFailed,
      actorId: admin.id,
    });
  }

  @Get()
  @RequirePermission(PERMISSIONS.paymentRead)
  list(@Query() query: ReconciliationListQueryDto) {
    return this.reconciliation.list({
      providerId: query.providerId,
      providerInstanceId: query.providerInstanceId,
      status: query.status,
      from: query.from,
      to: query.to,
      page: query.page,
      pageSize: query.pageSize,
    });
  }

  /** 对账批次日志导出 (CSV)。文件流直接写响应，不能走统一信封 */
  @Get("export.csv")
  @RequireAllPermissions(PERMISSIONS.paymentRead, PERMISSIONS.dataExport)
  async exportRuns(
    @Query() query: ReconciliationListQueryDto,
    @Res() res: Response,
  ) {
    const csv = await this.reconciliation.exportRunsCsv({
      providerId: query.providerId,
      providerInstanceId: query.providerInstanceId,
      status: query.status,
      from: query.from,
      to: query.to,
    });
    sendCsv(res, "支付对账", csv);
  }

  /** 对账明细导出 (CSV)。文件流直接写响应，不能走统一信封 */
  @Get(":id/items/export.csv")
  @RequireAllPermissions(PERMISSIONS.paymentRead, PERMISSIONS.dataExport)
  async exportItems(
    @Param("id") id: string,
    @Query() query: ReconciliationItemsQueryDto,
    @Res() res: Response,
  ) {
    const csv = await this.reconciliation.exportItemsCsv(id, query.result);
    sendCsv(res, "支付对账明细", csv);
  }

  @Get(":id/items")
  @RequirePermission(PERMISSIONS.paymentRead)
  items(@Param("id") id: string, @Query() query: ReconciliationItemsQueryDto) {
    return this.reconciliation.items(id, {
      result: query.result,
      page: query.page,
      pageSize: query.pageSize,
    });
  }

  @Post("import")
  @RequirePermission(PERMISSIONS.financeReconcile)
  @UseInterceptors(
    FileInterceptor("file", {
      storage: memoryStorage(),
      limits: { fileSize: 20 * 1024 * 1024 },
    }),
  )
  async import(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: ReconciliationImportDto,
    @AdminUser() admin: AdminUserType,
  ) {
    if (!file?.buffer?.length)
      throw new AppError(40001, "请上传对账单文件 (字段名 file)", 400);
    const name = file.originalname ?? "bill.csv";
    const isCsv = /\.csv$/i.test(name);
    const isAlipayZip = /\.zip$/i.test(name) && dto.providerId === "alipay";
    if (!isCsv && !isAlipayZip) {
      throw new AppError(40001, "对账单只支持 .csv，或支付宝渠道的 .zip", 400);
    }
    return this.reconciliation.importCsv({
      providerId: dto.providerId,
      providerInstanceId: dto.providerInstanceId,
      billDate: dto.billDate,
      file: file.buffer,
      fileName: name,
      actorId: admin.id,
    });
  }
}

