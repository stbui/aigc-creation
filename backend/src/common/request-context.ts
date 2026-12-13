/**
 * 请求上下文（requestId 贯穿）。
 *
 * 解决什么问题
 * -----------
 * 用户报障时只有一句话「刚才生成失败了」。日志里有几百条错误，没有一条能和
 * 这次请求对上 —— 前端看到的错误响应、后端落盘的异常、模型通道的调用记录
 * 是三份互不相干的文本。
 *
 * 这里用 `AsyncLocalStorage` 在请求入口生成/透传一个 requestId：
 *   · 响应头 `X-Request-Id` 回写给前端（前端在错误提示里透出）；
 *   · 异常响应体带上 `requestId`；
 *   · 日志行前缀带上 `[rid=...]`；
 *   · 业务代码可用 `currentRequestId()` 取到，无需层层传参。
 *
 * 为什么用 AsyncLocalStorage 而不是把 request 塞进全局
 * -------------------------------------------------
 * 全局变量在并发请求下会串号（A 请求读到 B 的 id），排障时比没有更糟。
 * AsyncLocalStorage 天然按异步调用链隔离，且对现有函数签名零侵入。
 *
 * 客户端传入的 `X-Request-Id` 会做**格式白名单**后采用（便于前后端串联），
 * 但只接受 `[A-Za-z0-9_-]{8,64}` —— 放任任意字符串进日志等于给了日志注入入口。
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import type { NextFunction, Request, Response } from 'express';

export const REQUEST_ID_HEADER = 'x-request-id';

const INCOMING_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

interface RequestContext {
  requestId: string;
  /** 鉴权通过后由 JwtAuthGuard 回填，供日志与限流使用 */
  userId?: string;
  method?: string;
  path?: string;
  /** 客户端地址（`req.ip`，已剥离 IPv4-mapped IPv6 前缀） */
  clientIp?: string;
}

const storage = new AsyncLocalStorage<RequestContext>();

export function currentRequestId(): string | undefined {
  return storage.getStore()?.requestId;
}

/** 供守卫/日志使用；无上下文时返回 undefined（如脚本、定时任务） */
export function currentRequestContext(): Readonly<RequestContext> | undefined {
  return storage.getStore();
}

/**
 * 当前请求的客户端地址。
 *
 * 供调用记录使用：`ApiCallLog.clientIp` 要回答「这次上游调用是谁触发的」，
 * 异步任务里已经没有原始 `req`，只能靠这里在请求作用域内取一次再随任务带上。
 *
 * 没有上下文（脚本 / 定时任务）时返回 undefined —— 调用方据此写空串，
 * 而不是编一个「本机」。
 */
export function currentClientIp(): string | undefined {
  return storage.getStore()?.clientIp;
}

/** 鉴权成功后回填 userId（不产生新上下文，只补充当前这一条） */
export function bindRequestUser(userId: string): void {
  const store = storage.getStore();
  if (store) store.userId = userId;
}

/** Express 中间件：必须注册在任何路由/守卫之前 */
export function requestContextMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.headers[REQUEST_ID_HEADER];
  const requestId =
    typeof incoming === 'string' && INCOMING_ID_RE.test(incoming) ? incoming : randomUUID();

  res.setHeader('X-Request-Id', requestId);
  // 跨域暴露头统一由 main.ts 的 CORS 配置声明：这里再 setHeader 会被 cors()
  // 整头覆盖，两处各写一份必然漂移（Retry-After 曾因此丢失）。
  (req as Request & { requestId?: string }).requestId = requestId;

  /*
   * 客户端地址取 `req.ip`：是否信任 `X-Forwarded-For` 由 `trust proxy` 决定
   * （见 main.ts 的 RATE_LIMIT_TRUST_PROXY），这里不另写一套解析 —— 两处口径
   * 不一致时会出现「限流按真实 IP、调用记录按代理 IP」这种对不上的现象。
   */
  storage.run(
    {
      requestId,
      method: req.method,
      path: req.originalUrl?.split('?')[0],
      clientIp: normalizeClientIp(req.ip || req.socket?.remoteAddress),
    },
    () => {
      next();
    },
  );
}

/**
 * 规范化客户端地址：剥掉 IPv4-mapped IPv6 前缀，非 IP 一律丢弃。
 *
 * 与支付链路（`payments/controllers/payments.controller.ts` 的 `normalizeClientIp`）同一口径：
 * `::ffff:127.0.0.1` 与 `127.0.0.1` 是同一条记录，存两种写法只会让检索变麻烦；
 * 拿不到合法地址时返回 undefined，由调用方写空串。
 */
export function normalizeClientIp(raw?: string): string | undefined {
  const value = String(raw ?? '').trim();
  if (value === '') return undefined;
  const candidate = value.startsWith('::ffff:') ? value.slice(7) : value;
  return isIP(candidate) ? candidate : undefined;
}
