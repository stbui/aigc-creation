/**
 * 后台全量渠道模型视图（/api/v1/admin/channel-models）。
 *
 * 与 /admin/channels/health 的区别：后者是当前状态（启停 / 协议 / 冷却），
 * 本端点是历史表现（成功率 / 耗时）。值班时两个都要看 ——
 * 「现在没冷却但 24h 成功率 40%」和「现在冷却中但 7d 成功率 99%」
 * 要做的动作完全不同。
 */

import { Controller, Get, Query } from "@nestjs/common";
import { RequirePermission } from "../../admin/admin.decorator";
import { PERMISSIONS } from "../../admin/permissions";
import { ChannelModelService } from "./channel-model.service";
import { ChannelModelMetricsService } from "./channel-model-metrics.service";

@Controller("admin/channel-models")
export class AdminChannelModelsController {
  constructor(
    private readonly channelModels: ChannelModelService,
    private readonly metrics: ChannelModelMetricsService,
  ) {}

  /**
   * 跨渠道模型列表。
   *
   * `includeDisabled=1` 时含已停用的模型（后台「全部模型」视图用 —— 那里
   * 要能看到并重新启用停用项）；默认只给启用的模型（前台模型的线路选择器
   * 用 —— 停用线路进了下拉会让人以为「选了就能用」）。
   */
  @Get()
  @RequirePermission(PERMISSIONS.channelModelRead)
  async list(
    @Query("channelId") channelId?: string,
    @Query("includeDisabled") includeDisabled?: string,
  ) {
    // 包裹成 { models }：与参考实现契约一致，前端读 .models
    // 必须 await，否则序列化成 `{"models":{}}`。
    return {
      models: await this.channelModels.listAll(
        channelId ? String(channelId) : undefined,
        String(includeDisabled ?? "") === "1",
      ),
    };
  }

  /**
   * 线路健康指标（24h / 7d 成功率、P95、最近样本）。
   *
   * 与 `/admin/channels/health` 的区别：后者是**当前状态**（启停 / 协议 /
   * 冷却），本端点是**历史表现**（成功率 / 耗时）。值班时两个都要看 ——
   * 「现在没冷却但 24h 成功率 40%」和「现在冷却中但 7d 成功率 99%」
   * 要做的动作完全不同。
   */
  @Get("health")
  @RequirePermission(PERMISSIONS.channelModelRead)
  async health(@Query("channelId") channelId?: string) {
    return {
      items: await this.metrics.list(channelId ? String(channelId) : undefined),
    };
  }
}
