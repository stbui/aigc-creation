import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { RequireAllPermissions, RequirePermission } from '../admin.decorator';
import { PERMISSIONS } from '../permissions';
import { sendCsv } from '../../common/csv-response';
import { CampaignService } from '../../marketing/campaign.service';
import { CampaignListQueryDto, UpsertCampaignDto } from '../dto/marketing.dto';

/** 营销中心 · 限时活动 (B-65)。 */
@Controller('admin/campaigns')
@RequirePermission(PERMISSIONS.marketingRead)
export class AdminCampaignsController {
  constructor(private readonly campaigns: CampaignService) {}

  @Get()
  list(@Query() query: CampaignListQueryDto) {
    return this.campaigns.listCampaigns({
      page: query.page,
      pageSize: query.pageSize,
      type: query.type,
      status: query.status,
      effective: query.effective,
      keyword: query.keyword,
      from: query.from,
      to: query.to,
    });
  }

  /** 导出限时活动 (CSV)。必须声明在 `:id` 之前，筛选口径与列表一致。 */
  @Get('export')
  @RequireAllPermissions(PERMISSIONS.marketingRead, PERMISSIONS.dataExport)
  async export(@Res() res: Response, @Query() query: CampaignListQueryDto) {
    const csv = await this.campaigns.exportCsvForAdmin({
      type: query.type,
      status: query.status,
      effective: query.effective,
      keyword: query.keyword,
      from: query.from,
      to: query.to,
    });
    sendCsv(res, 'campaigns', csv);
  }

  @Post()
  @RequirePermission(PERMISSIONS.marketingWrite)
  create(@Body() dto: UpsertCampaignDto) {
    return this.campaigns.createCampaign(this.campaignInput(dto));
  }

  @Patch(':id')
  @RequirePermission(PERMISSIONS.marketingWrite)
  update(@Param('id') id: string, @Body() dto: UpsertCampaignDto) {
    return this.campaigns.updateCampaign(id, this.campaignInput(dto));
  }

  /** payload 逐字段投影: 嵌套 DTO 实例不流入 service */
  private campaignInput(dto: UpsertCampaignDto) {
    return {
      name: dto.name,
      type: dto.type,
      payload: dto.payload
        ? {
            productId: dto.payload.productId,
            priceCents: dto.payload.priceCents,
            capabilityIds: dto.payload.capabilityIds,
            title: dto.payload.title,
            body: dto.payload.body,
            ctaText: dto.payload.ctaText,
            ctaUrl: dto.payload.ctaUrl,
          }
        : undefined,
      startAt: dto.startAt,
      endAt: dto.endAt,
      status: dto.status,
      onlyNewUsers: dto.onlyNewUsers,
    };
  }

  @Patch(':id/toggle')
  @RequirePermission(PERMISSIONS.marketingWrite)
  toggle(@Param('id') id: string) {
    return this.campaigns.toggleCampaign(id);
  }

  @Delete(':id')
  @RequirePermission(PERMISSIONS.marketingWrite)
  remove(@Param('id') id: string) {
    return this.campaigns.deleteCampaign(id);
  }
}
