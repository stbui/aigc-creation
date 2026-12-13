/**
 * 系统渠道中转的共享处理。
 *
 * 两个入口（显式 `/ai/system/:channelId/*path` 与短路径 `/:channelId/*path`）
 * 的唯一差别是渠道 id 从哪来，其余（读体、配额、透传）必须完全一致 ——
 * 否则修好一个入口的 bug 会漏掉另一个。
 */

import type { ConfigService } from '@nestjs/config';
import type { AppConfigValues } from '../../config/env.validation';
import type { Request, Response } from 'express';
import { messageOf } from '../../common/text';
import { PROXY_IDEMPOTENCY_HEADER, PROXY_SCENE, PROXY_SCENE_HEADER } from './proxy.constants';
import { ProxyBodyTooLargeError, headerText, readProxyBody, writeProxyError } from './proxy.http';
import { readProxyLimits } from './proxy.config';
import type { SystemProxyService } from './system-proxy.service';

/** 系统中转的限流配额（每条渠道共用；`MODEL_PROXY_SYSTEM_RATE_LIMIT` 可覆盖） */
export const SYSTEM_RATE_LIMIT = { limit: 120, windowSec: 60 };

export async function relaySystem(
  config: ConfigService<AppConfigValues, true>,
  proxy: SystemProxyService,
  req: Request & { user?: { id: string } },
  res: Response,
  channelId: string,
  providerPath: string,
): Promise<void> {
  const limits = readProxyLimits(config);
  let body: Buffer;
  try {
    body = await readProxyBody(req, limits.systemRequestBytes);
  } catch (error) {
    if (error instanceof ProxyBodyTooLargeError) {
      writeProxyError(
        res,
        413,
        40001,
        `请求体超过中转上限（${Math.round(limits.systemRequestBytes / 1024 / 1024)}MB）`,
      );
      // 剩余字节必须丢弃，否则连接会因未读完请求体而挂住
      req.resume();
      return;
    }
    writeProxyError(res, 400, 40001, messageOf(error) || '请求体读取失败');
    return;
  }

  await proxy.proxy({
    userId: String(req.user?.id ?? ''),
    channelId: String(channelId ?? ''),
    method: String(req.method ?? ''),
    providerPath,
    query: queryOf(req),
    contentType: headerText(req.headers['content-type']),
    accept: headerText(req.headers['accept']),
    scene: headerText(req.headers[PROXY_SCENE_HEADER]).trim() || PROXY_SCENE,
    idempotencyKey: headerText(req.headers[PROXY_IDEMPOTENCY_HEADER]).trim(),
    body,
    res,
  });
}

/**
 * Express 5 的通配参数是**分段数组**（`['v1','chat','completions']`），
 * 需要还原成带前导斜杠的路径交给 `normalizeProxyPath` 做点段归一。
 */
export function wildcardPath(value: unknown): string {
  if (Array.isArray(value)) return `/${value.map((part) => String(part)).join('/')}`;
  return `/${String(value ?? '')}`;
}

/** 查询串从 `originalUrl` 取：`req.query` 已被 Express 解析并可能改形（数组/嵌套） */
function queryOf(req: Request): URLSearchParams {
  const raw = String(req.originalUrl ?? req.url ?? '');
  const index = raw.indexOf('?');
  return new URLSearchParams(index >= 0 ? raw.slice(index + 1) : '');
}
