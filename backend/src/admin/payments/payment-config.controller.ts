import { Body, Controller, Get, Param, Patch, Post, Put } from '@nestjs/common';
import {
  AdminUser,
  RequirePermission,
  type AdminUser as AdminUserType,
} from '../admin.decorator';
import { PERMISSIONS } from '../permissions';
import { AdminPaymentsService } from './payment-admin.service';
import { PaymentConfigService } from '../../payments/payment-config.service';
import { AdminSettingsService } from '../settings.service';
import {
  PaymentProviderConfigUpdateDto,
  PaymentProviderInstanceCreateDto,
  PaymentProviderInstanceOrderDto,
  PaymentSettingsUpdateDto,
} from '../dto/payment-admin.dto';

/**
 * 后台「支付充值」—— 渠道配置、站点币种、充值商品。
 *
 * 权限口径：
 *   · 读取  `payment.read`
 *   · 保存渠道配置 `payment.write`（高危）
 *   · 商品编辑 `product.write`
 */
@Controller("admin/payments")
export class AdminPaymentConfigController {
  constructor(
    private readonly admin: AdminPaymentsService,
    private readonly configs: PaymentConfigService,
    private readonly settings: AdminSettingsService,
  ) {}

  @Get("providers")
  @RequirePermission(PERMISSIONS.paymentRead)
  async providers() {
    const items = await this.configs.listAdmin();
    return { items, total: items.length, page: 1, pageSize: items.length };
  }

  @Post("providers/:providerId/instances")
  @RequirePermission(PERMISSIONS.paymentWrite)
  async createInstance(
    @Param("providerId") providerId: string,
    @Body() dto: PaymentProviderInstanceCreateDto,
    @AdminUser() admin: AdminUserType,
  ) {
    const instance = await this.configs.createInstance(
      providerId,
      {
        name: dto.name,
        values: dto.values,
        closeAfterMinutes: dto.closeAfterMinutes,
        minAmountCents: dto.minAmountCents,
        maxAmountCents: dto.maxAmountCents,
        dailyLimitCents: dto.dailyLimitCents,
        refundEnabled: dto.refundEnabled,
        paymentMethods: dto.paymentMethods,
      },
      admin.id,
    );
    return { instance };
  }

  @Put("providers/:providerId/instances/:instanceId/config")
  @RequirePermission(PERMISSIONS.paymentWrite)
  saveInstance(
    @Param("providerId") providerId: string,
    @Param("instanceId") instanceId: string,
    @Body() dto: PaymentProviderConfigUpdateDto,
    @AdminUser() admin: AdminUserType,
  ) {
    return this.configs.saveInstanceVersion(
      providerId,
      instanceId,
      {
        enabled: dto.enabled,
        closeAfterMinutes: dto.closeAfterMinutes,
        values: dto.values,
        name: dto.name,
        minAmountCents: dto.minAmountCents,
        maxAmountCents: dto.maxAmountCents,
        dailyLimitCents: dto.dailyLimitCents,
        refundEnabled: dto.refundEnabled,
        paymentMethods: dto.paymentMethods,
      },
      admin.id,
    );
  }

  @Patch("providers/:providerId/instances/order")
  @RequirePermission(PERMISSIONS.paymentWrite)
  reorderInstances(
    @Param("providerId") providerId: string,
    @Body() dto: PaymentProviderInstanceOrderDto,
    @AdminUser() admin: AdminUserType,
  ) {
    return this.configs.reorderInstances(providerId, dto.instanceIds, admin.id);
  }

  @Get("settings")
  @RequirePermission(PERMISSIONS.paymentRead)
  settingsView() {
    return this.admin.settingsView();
  }

  @Put("settings")
  @RequirePermission(PERMISSIONS.paymentWrite)
  async saveSettings(
    @Body() dto: PaymentSettingsUpdateDto,
    @AdminUser() admin: AdminUserType,
  ) {
    const updates: Record<string, string> = {};
    if (dto.defaultCurrency !== undefined) {
      updates["payment.defaultCurrency"] = dto.defaultCurrency;
    }
    if (dto.alipaySource !== undefined) {
      updates["payment.alipaySource"] = dto.alipaySource;
    }
    if (dto.wechatSource !== undefined) {
      updates["payment.wechatSource"] = dto.wechatSource;
    }
    await this.settings.updateAll(
      updates,
      [],
      admin.id,
    );
    return this.admin.settingsView();
  }
}

