import { clearStoredEmail, clearToken, getToken } from './auth';
import { API_ROOT, extractErrorMessage, unwrapEnvelope } from './http';

/**
 * 请求管线（唯一入口）。
 *
 * 拆分自 `api.ts`：`ApiError` 与 `request` 是各域接口模块的公共底座，
 * 单独成文件后 `api-*` 模块之间不再经聚合出口互相引用。
 */

export class ApiError extends Error {
  status: number;
  /** 后端 X-Request-Id / 响应体 requestId —— 供用户报障时提供 */
  requestId: string | null;
  /** 429 时后端给的等待秒数（Retry-After），供按钮做倒计时 */
  retryAfter: number | null;
  /**
   * 后端业务错误码（响应体 `code`），如 40001 / 40905 / 40906。
   *
   * 状态码只能分「400 参数错」与「409 冲突」，**分不清是哪条规则**：
   * 退款金额超上限（40001 硬约束）和超出可配退款规则（40905/40906/40907）
   * 在页面上同形，运营只能看到一句文案。带上业务码才能给出可执行的提示
   * （去调规则 / 改金额）。
   */
  code: number | null;
  constructor(
    message: string,
    status = 0,
    extra: {
      requestId?: string | null;
      retryAfter?: number | null;
      code?: number | null;
    } = {},
  ) {
    super(message);
    this.status = status;
    this.requestId = extra.requestId ?? null;
    this.retryAfter = extra.retryAfter ?? null;
    this.code = extra.code ?? null;
    this.name = 'ApiError';
  }
}

const BASE = API_ROOT;

interface RequestOptions {
  method?: string;
  headers?: HeadersInit;
  signal?: AbortSignal | null;
  /** 是否把请求号拼进用户看到的错误文案；后台排障默认保留。 */
  showRequestIdInMessage?: boolean;
  // 具体 DTO 类型 (LoginRequest 等) 没有索引签名, 不能直接赋值给 Record<string, unknown>,
  // 故用 unknown 收口后在运行时 JSON.stringify。
  body?: BodyInit | Record<string, unknown> | object | null;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let body: BodyInit | null | undefined;
  if (options.body && options.body instanceof FormData) {
    body = options.body;
  } else if (options.body) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(options.body);
  } else {
    body = undefined;
  }

  const res = await fetch(`${BASE}${path}`, {
    method: options.method,
    headers,
    body,
    signal: options.signal,
  });

  // 后端 ResponseInterceptor 把所有成功响应包成 { code: 0, data, message: '' },
  // 必须先剥掉外层信封才能拿到业务数据, 否则每个调用都只拿到 {code,data,message}。
  if (!res.ok) {
    // 401 分两种, 语义完全不同:
    //   a) 本地无 token —— guest 触发了需要身份的动作 (提交/上传/建项目)。
    //      路由已对外开放, 这里不跳登录页, 而是广播 `auth:required` 让 AuthProvider
    //      打开登录弹窗 (与线上实拍「未登录点生成 → 弹登录框」同构), 并把错误文案改成
    //      「请先登录」, 避免页面上弹一个语义不清的「未认证」。
    //   b) 本地有 token 但失效 —— 清凭证并广播 `auth:unauthorized` 走登出。
    // 登录接口自身的 401 (密码错误) 不算会话失效, 排除。
    if (res.status === 401 && path !== '/auth/login') {
      if (getToken()) {
        clearToken();
        clearStoredEmail();
        window.dispatchEvent(new Event('auth:unauthorized'));
      } else if ((options.method ?? 'GET').toUpperCase() !== 'GET') {
        /*
         * 只有**用户主动触发的写动作** (提交生成 / 上传 / 建项目) 才弹登录框。
         *
         * 页面加载的读请求 401 不弹: 路由已对外开放, 各页自己渲染未登录空态。
         * 若读请求也弹, guest 一进 /workbench 就被 `stats/overview` 的 401
         * 自动糊一脸登录墙 (实测 /credits 会连弹三组), 与
         * 「guest 不被动弹登录」的契约直接冲突。
         */
        window.dispatchEvent(new Event('auth:required'));
      }
    }
    let message = `请求失败（${res.status}）`;
    let requestId: string | null = res.headers.get('X-Request-Id');
    let bodyCode: unknown;
    try {
      const body = (await res.json()) as Record<string, unknown>;
      bodyCode = body.code;
      message = extractErrorMessage(body, message);
      if (typeof body.requestId === 'string') requestId = body.requestId;
    } catch {
      /* 保留默认文案 */
    }
    /*
     * 40302 = 账号被禁用 / 已注销（见后端 jwt-auth.guard）。
     *
     * 这种 403 不是「没权限」，而是会话主体已经不该继续用：token 本身没过期，
     * 后端每次请求都会拒。只处理 401 的话，用户会永远停在「看起来已登录、
     * 但所有请求都失败」的状态。按会话失效处理，清凭证并广播登出。
     */
    if (res.status === 403 && Number(bodyCode) === 40302 && getToken()) {
      clearToken();
      clearStoredEmail();
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    /*
     * 40303 = 后台重置的临时密码还没改。不是「没权限」，而是会话被限制在
     * /me 与 /me/password；保留 token，广播事件让 AuthProvider 弹出强制改密框。
     */
    if (res.status === 403 && Number(bodyCode) === 40303) {
      window.dispatchEvent(new Event('auth:password-change-required'));
    }
    /*
     * 40304 = 临时密码已过期。此时连 /me/password 都不放行，保留会话只会
     * 让用户停在一个所有请求都失败的状态；按会话失效处理，回登录页。
     */
    if (res.status === 403 && Number(bodyCode) === 40304 && getToken()) {
      clearToken();
      clearStoredEmail();
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    /*
     * 兜底的「请先登录」只适用于**会话缺失的被动 401**。
     *
     * 登录 / 注册接口的 401 是「凭证错误」（后端 40101 邮箱或密码错误），
     * 之前这里无条件覆盖，导致用户在登录页把密码打错，看到的是
     * 「请先登录」—— 用户本来就以为自己在登录，这个提示自相矛盾，
     * 多数人会以为页面卡住而不是密码错。鉴权入口的 401 原样透出后端文案。
     */
    const isAuthEntry = path.startsWith('/auth/');
    if (res.status === 401 && !getToken() && !isAuthEntry) message = '请先登录';
    /*
     * 5xx 才把请求号拼进文案: 这类错误用户无法自行解决, 报障时必须带上
     * 可检索的 id; 4xx 是用户输入问题, 屏幕上糊一串 uuid 只会干扰。
     * 限流 (429) 单独透出等待秒数, 前端可做倒计时。
     */
    if (res.status >= 500 && requestId && options.showRequestIdInMessage !== false) {
      message = `${message}（请求号 ${requestId}）`;
    }
    const retryAfter = Number(res.headers.get('Retry-After') ?? '');
    throw new ApiError(message, res.status, {
      requestId,
      retryAfter: Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : null,
      code: Number.isFinite(Number(bodyCode)) ? Number(bodyCode) : null,
    });
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  if (!text) return undefined as T;

  return unwrapEnvelope<T>(JSON.parse(text));
}
