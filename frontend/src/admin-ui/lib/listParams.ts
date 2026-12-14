/**
 * 后台列表查询参数的归一化。各页的 `useList` 从 URL / 筛选状态里取值时
 * 反复写同一组转换，这里收口为纯函数，避免空串、NaN 的兜底口径在各页漂移。
 */

/** 可缺省的字符串查询参数：空串与缺失都视同未填。 */
export function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

/** 数字查询参数：非有限数字回落 `fallback`（通常是页码 / 每页条数）。 */
export function numberParam(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/**
 * 日期选择器给的是 `yyyy-MM-dd`（浏览器本地时区）；发送前补成当天 00:00:00。
 * 空值与非法日期都返回 `undefined`，由调用方决定是否带该条件。
 */
export function dayStartIso(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

/** 同 {@link dayStartIso}，取当天 23:59:59.999。 */
export function dayEndIso(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const date = new Date(`${value}T23:59:59.999`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}
