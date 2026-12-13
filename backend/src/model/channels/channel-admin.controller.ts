/**
 * 后台渠道接口（/api/v1/admin/channels）。
 *
 * 路由顺序有意如此：静态段（order / export / import / protocols / health）
 * 必须排在 :id 之前，否则 GET /admin/channels/order 会被当成渠道 id 命中。
 *
 * 渠道模型（`/admin/channels/:id/models*`）在 channel-nested-models-admin.controller.ts。
 */

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { AdminUser, RequireAllPermissions, RequirePermission } from "../../admin/admin.decorator";
import { PERMISSIONS } from "../../admin/permissions";
import { ProtocolCatalogService } from "../protocol/protocol-catalog.service";
import { ChannelHealthService } from "./channel-health.service";
import { ChannelModelMetricsService } from "./channel-model-metrics.service";
import { ChannelService } from "./channel.service";
import { type ChannelRequest, type SystemChannelExport } from "./channel.types";
import {
  ChannelExportBodyDto,
  ChannelImportBodyDto,
  ChannelListQueryDto,
  ChannelOrderBodyDto,
  ChannelWriteBodyDto,
} from "./dto/channel.dto";

@Controller("admin/channels")
export class AdminChannelsController {
  constructor(
    private readonly channels: ChannelService,
    private readonly protocols: ProtocolCatalogService,
    private readonly health: ChannelHealthService,
    private readonly metrics: ChannelModelMetricsService,
  ) {}

  /* ── 渠道 ─────────────────────────────────────────────── */

  @Get()
  @RequirePermission(PERMISSIONS.channelRead)
  list(@Query() query: ChannelListQueryDto) {
    return this.channels.list(query);
  }

  /** 静态路由必须排在 `:id` 之前 */
  @Get("order")
  @RequirePermission(PERMISSIONS.channelRead)
  async order() {
    // 包裹成 { items }：与参考实现的路由顺序端点契约一致，
    // 前端读 .items 而不是裸数组。
    //
    // 必须 await：`{ items: promise }` 会被 JSON 序列化成 `{"items":{}}`，
    // 前端拿到空对象后再 .map 就是「Cannot read properties of undefined」。
    return { items: await this.channels.order("") };
  }

  /**
   * 可选协议目录（渠道模型表单的协议来源，也用于保存期能力校验）。
   *
   * 必须排在 `:id` 之前：`protocols` 会被当成渠道 id 命中 `GET /admin/channels/:id`。
   * `capability` 由前端按所选能力过滤，避免把文本协议配进生图通道。
   */
  @Get("protocols")
  @RequirePermission(PERMISSIONS.channelModelRead)
  protocolCatalog(@Query("capability") capability?: string) {
    return {
      protocols: this.protocols.list(
        capability ? String(capability) : undefined,
      ),
    };
  }

  /**
   * 线路健康（一行 = 一条渠道模型）。
   *
   * 后台值班塔与排障入口读这里：冷却状态来自本进程的 `RouteHealthService`，
   * 与调度器判定用的是同一份数据，不另算一套。
   */
  @Get("health")
  @RequirePermission(PERMISSIONS.channelRead)
  async healthSnapshot() {
    return { items: await this.health.list() };
  }

  /**
   * 解除本进程内全部线路冷却。
   *
   * 冷却只在 401/403/404/429 这类明确可归因的失败上写入，正常情况下等它自然
   * 到期即可。运维确认上游已恢复后手动解除，省掉「改完配置还要再等十分钟」。
   * 多实例部署时只影响处理本次请求的实例，与冷却的进程内语义一致。
   */
  @Post("health/reset")
  @RequirePermission(PERMISSIONS.channelWrite)
  async resetHealth() {
    const cleared = this.health.resetCooling();
    // 指标列表缓存 30s，里面带着冷却快照；不失效的话刚解除完页面还会显示「冷却中」
    await this.metrics.invalidate();
    return { cleared };
  }

  @Put("order")
  @RequirePermission(PERMISSIONS.channelWrite)
  async saveOrder(@Body() body: ChannelOrderBodyDto) {
    await this.channels.saveOrder("", body.ids ?? [], body.expectedIds ?? []);
    return { ok: true };
  }

  @Post("export")
  @RequireAllPermissions(PERMISSIONS.channelRead, PERMISSIONS.dataExport)
  export(@Body() body: ChannelExportBodyDto) {
    return this.channels.exportChannels(body?.ids ?? []);
  }

  @Post("import")
  @RequirePermission(PERMISSIONS.channelWrite)
  import(@Body() body: ChannelImportBodyDto) {
    return this.channels.importChannels(body as unknown as SystemChannelExport);
  }

  @Post()
  @RequirePermission(PERMISSIONS.channelWrite)
  create(@Body() body: ChannelWriteBodyDto) {
    return this.channels.create(body as ChannelRequest);
  }

  @Get(":id")
  @RequirePermission(PERMISSIONS.channelRead)
  get(@Param("id") id: string) {
    return this.channels.get(id);
  }

  @Patch(":id")
  @RequirePermission(PERMISSIONS.channelWrite)
  update(@Param("id") id: string, @Body() body: ChannelWriteBodyDto) {
    return this.channels.update(id, body as ChannelRequest);
  }

  @Delete(":id")
  @RequirePermission(PERMISSIONS.channelWrite)
  async remove(@Param("id") id: string) {
    await this.channels.remove(id);
    return { ok: true };
  }

  @Post(":id/duplicate")
  @RequirePermission(PERMISSIONS.channelWrite)
  duplicate(@Param("id") id: string, @AdminUser() actor: AdminUser) {
    // 归属人写进渠道：复制出的渠道要能查到「是谁建的」
    return this.channels.duplicate(id, actor?.id ?? "");
  }
}
