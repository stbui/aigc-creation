/**
 * 后台渠道下的渠道模型接口（/api/v1/admin/channels/:id/models）。
 *
 * 与 `/admin/channel-models`（跨渠道视图，见 channel-model-admin.controller.ts）
 * 分开：这里按单个渠道操作模型，路由段数与 `/admin/channels/:id` 不同，不会互相遮挡。
 *
 * 会真实调用上游的三个端点必须限流。
 *
 * 拉取目录 / 导入模型 / 连通性测试都会用**渠道里的真实凭证**打上游，
 * 每次调用都产生供应商成本并占用上游并发槽。没有限流时，
 * 拿到 `channel.model_write` 的账号可以把它当刷上游的通道 ——
 * 与 `/ai/models` 已有的 30 次/分保护自相矛盾。
 *
 * 配额与参考实现一致（open-ai-canvas `handler/finance.go`）：
 * fetch/import 各 10 次/分，test 5 次/分，均按用户维度。
 */

import { Body, Controller, Delete, Get, Param, Patch, Post, Put } from '@nestjs/common';
import { AdminUser, RequirePermission } from '../../admin/admin.decorator';
import { AppError } from '../../common/app.exception';
import { RateLimit, type RateLimitOptions } from '../../common/rate-limit.guard';
import { PERMISSIONS } from '../../admin/permissions';
import { CapabilityModelAdminService } from '../catalog/capability-model.admin.service';
import { ProtocolTestService, type ProtocolTestRequest } from '../protocol/protocol-test.service';
import { ModelCatalogService } from '../catalog/model-catalog.service';
import { ChannelModelService } from './channel-model.service';
import { ChannelService } from './channel.service';
import { type ChannelModelRequest } from './channel.types';
import {
  ChannelBatchDeleteBodyDto,
  ChannelEnabledBodyDto,
  ChannelModelImportBodyDto,
  ChannelModelRepriceBodyDto,
  ChannelModelTestBodyDto,
  ChannelModelWriteBodyDto,
  ChannelOrderBodyDto,
  ChannelSortBodyDto,
} from './dto/channel.dto';

const RL_CHANNEL_FETCH: RateLimitOptions = {
  name: 'channel-model-fetch',
  limit: 10,
  windowSec: 60,
  scope: 'user',
};

const RL_CHANNEL_IMPORT: RateLimitOptions = {
  name: 'channel-model-import',
  limit: 10,
  windowSec: 60,
  scope: 'user',
};

const RL_CHANNEL_TEST: RateLimitOptions = {
  name: 'channel-model-test',
  limit: 5,
  windowSec: 60,
  scope: 'user',
};

@Controller('admin/channels')
export class AdminChannelNestedModelsController {
  constructor(
    private readonly channels: ChannelService,
    private readonly channelModels: ChannelModelService,
    private readonly protocolTest: ProtocolTestService,
    private readonly catalog: ModelCatalogService,
    private readonly capabilityModels: CapabilityModelAdminService,
  ) {}

  @Get(':id/models')
  @RequirePermission(PERMISSIONS.channelModelRead)
  async models(@Param('id') id: string) {
    // 包裹成 { models }：与参考实现契约一致，前端读 .models
    // 必须 await，否则序列化成 `{"models":{}}`。
    return { models: await this.channelModels.list(id) };
  }

  @Get(':id/models/order')
  @RequirePermission(PERMISSIONS.channelModelRead)
  async modelOrder(@Param('id') id: string) {
    return { items: await this.channels.order(id) };
  }

  @Put(':id/models/order')
  @RequirePermission(PERMISSIONS.channelModelWrite)
  async saveModelOrder(@Param('id') id: string, @Body() body: ChannelOrderBodyDto) {
    await this.channels.saveOrder(id, body.ids ?? [], body.expectedIds ?? []);
    return { ok: true };
  }

  @Post(':id/models')
  @RequirePermission(PERMISSIONS.channelModelWrite)
  createModel(@Param('id') id: string, @Body() body: ChannelModelWriteBodyDto) {
    return this.channelModels.save(id, '', body as ChannelModelRequest);
  }

  /**
   * 读取上游模型目录（只读，不写库）。用渠道已保存的凭证在服务端发起请求，
   * 密钥不经过浏览器。
   */
  @Post(':id/models/fetch')
  @RequirePermission(PERMISSIONS.channelModelRead)
  @RateLimit(RL_CHANNEL_FETCH)
  async fetchModels(@Param('id') id: string) {
    return { models: await this.catalog.preview(id) };
  }

  /**
   * 导入勾选的上游模型。
   *
   * 带统一配置（或渠道配置了默认商品）时，导入即为完整商品；否则只建骨架行，
   * 由管理员逐条声明能力、协议与售价。
   */
  @Post(':id/models/import')
  @RequirePermission(PERMISSIONS.channelModelWrite)
  @RateLimit(RL_CHANNEL_IMPORT)
  async importModels(@Param('id') id: string, @Body() body: ChannelModelImportBodyDto) {
    const result = await this.catalog.import(id, body.models ?? [], body.config);
    const bindings = body.capabilitiesByModel
      ? await this.capabilityModels.publishByKeys(id, body.capabilitiesByModel)
      : [];
    return { ...result, bindings };
  }

  @Patch(':id/models/:modelId')
  @RequirePermission(PERMISSIONS.channelModelWrite)
  updateModel(
    @Param('id') id: string,
    @Param('modelId') modelId: string,
    @Body() body: ChannelModelWriteBodyDto,
  ) {
    return this.channelModels.save(id, modelId, body as ChannelModelRequest);
  }

  @Delete(':id/models/:modelId')
  @RequirePermission(PERMISSIONS.channelModelWrite)
  async removeModel(@Param('id') id: string, @Param('modelId') modelId: string) {
    const deleted = await this.channelModels.removeMany(id, [modelId]);
    return { ok: true, deleted };
  }

  @Post(':id/models/batch-delete')
  @RequirePermission(PERMISSIONS.channelModelWrite)
  async batchDeleteModels(@Param('id') id: string, @Body() body: ChannelBatchDeleteBodyDto) {
    const targets = body.targets();
    if (targets.length === 0) {
      throw new AppError(40001, '请选择要删除的渠道模型', 400);
    }
    const deleted = await this.channelModels.removeMany(id, targets);
    // 同时给出 ok 与 deleted：参考实现读 ok，本仓前端读 deleted
    return { ok: true, deleted };
  }

  /**
   * 批量调价：前端按「成本 × (1 + 加价率)」算好最终售价后提交。
   * 价格版本不一致（期间有人改过价）时整批拒绝，不部分落库。
   */
  @Post(':id/models/batch-reprice')
  @RequirePermission(PERMISSIONS.channelModelWrite)
  async batchRepriceModels(@Param('id') id: string, @Body() body: ChannelModelRepriceBodyDto) {
    const updated = await this.channelModels.repriceMany(id, body.models ?? []);
    return { updated };
  }

  /**
   * 连通性测试：用渠道真实凭证发一次最小请求。
   *
   * 走的是与正式任务完全相同的协议、出站策略与鉴权，唯一区别是不建任务、
   * 不扣费；结果同时落 `ApiCallLog`（`billable=false`），后台「调用记录」
   * 页据此展示。可测未保存的模型草稿，因此入参允许携带表单当前值。
   */
  @Post(':id/models/test')
  @RequirePermission(PERMISSIONS.channelTest)
  @RateLimit(RL_CHANNEL_TEST)
  testModel(
    @Param('id') id: string,
    @Body() body: ChannelModelTestBodyDto,
    @AdminUser() user: AdminUser,
  ) {
    return this.protocolTest.test(id, body as ProtocolTestRequest, user?.id ?? 'unknown');
  }

  @Patch(':id/models/:modelId/enabled')
  @RequirePermission(PERMISSIONS.channelModelWrite)
  async setModelEnabled(
    @Param('id') id: string,
    @Param('modelId') modelId: string,
    @Body() body: ChannelEnabledBodyDto,
  ) {
    await this.channelModels.setEnabled(id, modelId, body.enabled);
    return { ok: true };
  }

  @Patch(':id/models/:modelId/sort')
  @RequirePermission(PERMISSIONS.channelModelWrite)
  async setModelSort(
    @Param('id') id: string,
    @Param('modelId') modelId: string,
    @Body() body: ChannelSortBodyDto,
  ) {
    await this.channelModels.updateSort(id, modelId, body.sortOrder);
    return { ok: true };
  }
}
