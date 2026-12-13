/**
 * 系统渠道中转短路径入口：`ANY /api/v1/:channelId/*path`。
 *
 * 兼容「把 base URL 配成 `https://host/api/v1/{channelId}`」的第三方 SDK。
 *
 * 只有「两段及以上、且首段不是保留前缀」才可能是中转；保留前缀（`tasks`、
 * `admin`、`models` 等）说明这是业务路由，回 404 交给标准信封 ——
 * **不能**把业务路由的错误吞成上游连接失败。
 *
 * 注册顺序：`ProxyModule` 在 `AppModule` 中最后一个导入，短路径 catch-all
 * 因此排在全部业务路由之后 —— 业务路由永远优先匹配。
 */

import { All, Controller, Param, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfigValues } from '../../config/env.validation';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '../../common/jwt-auth.guard';
import { RateLimit } from '../../common/rate-limit.guard';
import { isReservedApiPrefix } from './proxy.paths';
import { writeProxyError } from './proxy.http';
import { SystemProxyService } from './system-proxy.service';
import { relaySystem, SYSTEM_RATE_LIMIT, wildcardPath } from './system-proxy.relay';

@Controller()
@UseGuards(JwtAuthGuard)
export class ShortProxyController {
  constructor(
    private readonly config: ConfigService<AppConfigValues, true>,
    private readonly proxy: SystemProxyService,
  ) {}

  @All(':channelId/*path')
  @RateLimit({
    scope: 'user',
    name: 'proxy-system',
    limitEnv: 'MODEL_PROXY_SYSTEM_RATE_LIMIT',
    ...SYSTEM_RATE_LIMIT,
  })
  async relay(
    @Param('channelId') channelId: string,
    @Req() req: Request & { user?: { id: string } },
    @Res() res: Response,
  ): Promise<void> {
    if (isReservedApiPrefix(channelId)) {
      // 与未匹配路由同样的 404，不泄漏「这里其实有个中转入口」
      writeProxyError(res, 404, 40401, '接口不存在');
      return;
    }
    await relaySystem(this.config, this.proxy, req, res, channelId, wildcardPath(req.params.path));
  }
}
