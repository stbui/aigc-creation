/**
 * 上游超时的唯一读取入口（后台系统设置 `model.httpTimeoutMs` / `model.mediaTimeoutMs`）。
 *
 * 此前 `protocol/executor.ts` 把 5 分钟写进常量，`ENV_SPECS` 里的
 * 旧环境变量曾因此**完全没有消费点**：
 * 改了环境变量不报错也不生效，文档与四份 env 写的 120s / 180s 与实际跑的 300s
 * 长期不一致。超时是「钱」相关配置 —— 一次同步生图超过上限会被判 `42206`
 * 结果不明、账单要人工核对，所以这个开关必须真实可用。
 *
 * 两个回落值必须与 `ENV_SPECS` 的 `def` **逐字相同**：多写一份不同的数字，
 * 就等于把本次修掉的「两份事实源」重新造一遍（`timeout.config.spec.ts` 已经把
 * 这条对账做成断言）。配置树在启动期已校验类型与下限，正常路径读不到这里的
 * 回落，它只兜住不完整的注入（单测里的假 ConfigService）。
 *
 * 两条预算刻意分开：
 *   · `requestMs` 单次上游请求（create / poll）；
 *   · `mediaMs`  素材字节下载（multipart 输入图与产出图 / 视频）。
 * 产出文件通常比一次轮询慢得多，共用一个值会让「调大超时容纳慢模型」顺带把
 * 轮询的失败探测一起拖长。
 *
 * 与 `model/proxy/proxy.config.ts` 同一口径：业务代码只读这里，不各自
 * `config.get('model.*')`，否则回落规则会散落多处。
 */

import { SettingsService } from '../../common/settings.service';

/**
 * 单次上游请求超时的回落值，与 `ENV_SPECS` 的 `model.httpTimeoutMs` 同数。
 *
 * ⚠ 接上线即改变实际行为：此前两个变量**从未被读过**，所有上游请求实际跑的是
 * 原 `PROVIDER_HTTP_TIMEOUT_MS` 的 300s；本文件生效后按配置取值（四份 env 都显式
 * 写了值：开发 / 生产 120s、测试 30s，缺省回落本变量）。同步生图一旦超过上限会被
 * 判 `42206` 结果不明、账单要人工核对，因此慢厂商应在 `backend/.env.production`
 * **在后台系统设置中显式调大请求超时**，而不是把
 * 这里改回 300s —— 那只会重新造出第二份事实源。
 */
export const DEFAULT_HTTP_TIMEOUT_MS = 120_000;
/**
 * 素材下载超时的回落值。
 *
 * 产出下载此前与请求共用 300s；现在它有独立预算（`MODEL_MEDIA_TIMEOUT_MS`）。
 * 上限仍受 `MAX_MEDIA_BYTES` = 256MB 约束，大文件下载偏慢的渠道应单独调大本值，
 * 否则更容易落到「上游已出图、本地存不下」的 `retryOrFail` → 待核对路径。
 */
export const DEFAULT_MEDIA_TIMEOUT_MS = 180_000;

/** 一次派发所需的两条超时预算（毫秒） */
export interface ChannelTimeouts {
  requestMs: number;
  mediaMs: number;
}

/**
 * 从配置树读取超时。
 *
 * 回落只在「配置缺失或非法」时发生：`ENV_SPECS` 已经做过类型与下限校验，
 * 正常启动路径拿到的恒是合法值。留兜底是为了让不完整的注入（单测里的假
 * ConfigService）退回可用默认值，而不是 `undefined` 传进出站层变成 60s。
 */
export function readChannelTimeouts(_config?: unknown): ChannelTimeouts {
  const positiveMs = (key: 'model.httpTimeoutMs' | 'model.mediaTimeoutMs', fallback: number): number => {
    const configValue = typeof (_config as { get?: unknown })?.get === 'function'
      ? (_config as { get: (name: string) => unknown }).get(key)
      : undefined;
    const value = SettingsService.runtime(key, typeof configValue === 'number' ? configValue : fallback);
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback;
  };
  return {
    requestMs: positiveMs('model.httpTimeoutMs', DEFAULT_HTTP_TIMEOUT_MS),
    mediaMs: positiveMs('model.mediaTimeoutMs', DEFAULT_MEDIA_TIMEOUT_MS),
  };
}
