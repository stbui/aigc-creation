/**
 * 运行时环境判定的唯一读取点（导入期 / 纯函数场景）。
 *
 * 为什么需要它
 * -----------
 * 支付适配器在模块导入期就被 `adapters/registry.ts` 实例化成单例，拿不到
 * `ConfigService`；它们的 URL 白名单又是保存配置时求值的纯函数。这些地方
 * 需要判断「当前是不是生产」，只能读进程环境。
 *
 * 取值口径与 `ENV_SPECS` 的 `app.env` 完全一致：缺省 `development`，
 * 只认 `development` / `production` / `test`，大小写与空白归一。
 * 其它代码不再各自拼 `process.env.NODE_ENV === 'production'`。
 *
 * 能拿到 `ConfigService` 的代码仍以 `config.get('app.env')` 为准 ——
 * 配置层是单一事实源，本文件只服务拿不到 DI 的两类调用点。
 */
export type AppEnv = 'development' | 'production' | 'test';

/** 允许的环境名；与 `ENV_SPECS` 中 `app.env` 的 oneOf 列表保持一致 */
export const APP_ENVS: readonly AppEnv[] = ['development', 'production', 'test'];

export function readAppEnv(env: NodeJS.ProcessEnv = process.env): AppEnv {
  const raw = String(env.NODE_ENV ?? '').trim();
  return raw === 'production' || raw === 'test' ? raw : 'development';
}

export function isProductionEnv(env: NodeJS.ProcessEnv = process.env): boolean {
  return readAppEnv(env) === 'production';
}
