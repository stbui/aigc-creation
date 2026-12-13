import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { RequirePermission } from '../admin.decorator';
import { PERMISSIONS } from '../permissions';
import { AdminCommerceProductService } from './product-admin.service';
import {
  ProductCreateDto,
  ProductStatusDto,
  ProductUpdateDto,
} from '../dto/commerce.dto';

/**
 * 交易后台 · 商品 (B-34~B-36)。
 *
 * 权限点分离: product.read / product.write / product.delete。
 */
@Controller('admin')
export class AdminCommerceProductsController {
  constructor(private readonly productAdmin: AdminCommerceProductService) {}

  // ── 商品 (B-34~B-36) ────────────────────────────────────────────

  /** 商品列表 */
  @Get("products")
  @RequirePermission(PERMISSIONS.productRead)
  products(@Query("status") status?: string) {
    return this.productAdmin.listProducts(status);
  }

  /** 新建商品。默认下架, 确认无误后再上架 */
  @Post("products")
  @RequirePermission(PERMISSIONS.productWrite)
  createProduct(@Body() dto: ProductCreateDto) {
    // DTO → 领域入参显式映射: service 不感知 class-validator
    return this.productAdmin.createProduct({
      sku: dto.sku,
      name: dto.name,
      description: dto.description,
      type: dto.type,
      priceCents: dto.priceCents,
      originalPriceCents: dto.originalPriceCents,
      credits: dto.credits,
      creditsValidDays: dto.creditsValidDays,
      grantType: dto.grantType,
      status: dto.status,
      sortOrder: dto.sortOrder,
      currency: dto.currency,
      saleStrategy: dto.saleStrategy,
      periodDays: dto.periodDays,
      periodPurchaseLimit: dto.periodPurchaseLimit,
      stockTotal: dto.stockTotal,
      saleStartAt: dto.saleStartAt,
      saleEndAt: dto.saleEndAt,
    });
  }

  /**
   * 修改商品。
   *
   * 改价不影响已生成的订单 —— 订单存的是下单时快照, 这是交易系统的基本约定。
   */
  @Patch("products/:id")
  @RequirePermission(PERMISSIONS.productWrite)
  updateProduct(@Param("id") id: string, @Body() dto: ProductUpdateDto) {
    return this.productAdmin.updateProduct(id, {
      name: dto.name,
      description: dto.description,
      priceCents: dto.priceCents,
      originalPriceCents: dto.originalPriceCents,
      credits: dto.credits,
      creditsValidDays: dto.creditsValidDays,
      grantType: dto.grantType,
      status: dto.status,
      sortOrder: dto.sortOrder,
      currency: dto.currency,
      saleStrategy: dto.saleStrategy,
      periodDays: dto.periodDays,
      periodPurchaseLimit: dto.periodPurchaseLimit,
      stockTotal: dto.stockTotal,
      saleStartAt: dto.saleStartAt,
      saleEndAt: dto.saleEndAt,
    });
  }

  /** 上架/ 下架 (B-36)。下架不影响历史订单 */
  @Patch("products/:id/status")
  @RequirePermission(PERMISSIONS.productWrite)
  async setProductStatus(
    @Param("id") id: string,
    @Body() dto: ProductStatusDto,
  ) {
    const product = await this.productAdmin.updateProduct(id, {
      status: dto.status,
    });
    return { id: product.id, status: product.status };
  }

  /**
   * 删除商品（物理删除）。
   *
   * 只允许删除没有历史订单的 SKU；已有订单返回 409 并提示改为下架 ——
   * 退款与积分回收要回查该 SKU 的原价与发放积分，记录必须留着。
   */
  @Delete("products/:id")
  @RequirePermission(PERMISSIONS.productDelete)
  deleteProduct(@Param("id") id: string) {
    return this.productAdmin.deleteProduct(id);
  }
}
