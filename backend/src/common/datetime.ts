/** 时区与日期小工具：业务时区固定 Asia/Shanghai（+08:00），基于 UTC 毫秒偏移实现。 */

/** 上海时区相对 UTC 的偏移毫秒数（+08:00）。 */
export const SHANGHAI_OFFSET_MS = 8 * 3600 * 1000;

/** 一天的毫秒数。 */
export const DAY_MS = 24 * 3600 * 1000;

/** 把 UTC 时刻平移到上海时区的墙钟时间（读 UTC 字段即上海本地时间）。 */
export function toShanghai(date: Date): Date {
  return new Date(date.getTime() + SHANGHAI_OFFSET_MS);
}

/** 上海时区的日期键 `YYYY-MM-DD`。 */
export function shanghaiDateKey(date: Date): string {
  const shifted = toShanghai(date);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${shifted.getUTCFullYear()}-${p(shifted.getUTCMonth() + 1)}-${p(shifted.getUTCDate())}`;
}

/** PostgreSQL timestamp 字面量 `YYYY-MM-DDTHH:mm:ss.SSS+00:00`。 */
export function toDbDateTime(date: Date): string {
  return `${date.toISOString().slice(0, 23)}+00:00`;
}