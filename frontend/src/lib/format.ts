/**
 * C 端展示层格式化 —— 日期、数字与金额的唯一入口。
 *
 * 金额由 `lib/money` 实现并从这里转出：页面只认本文件，避免同一类格式化
 * 在各页各写一份后出现取整或时区口径漂移。全部是纯函数，不碰 React。
 *
 * 无法解析的输入不回显 `Invalid Date`，统一回落到调用方给的 fallback。
 */

export { formatYuan } from './money';

const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;

function shanghaiParts(iso: string): [string, string, string, string, string, string] | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const shifted = new Date(date.getTime() + SHANGHAI_OFFSET_MS);
  const pad = (value: number) => String(value).padStart(2, '0');
  return [
    String(shifted.getUTCFullYear()),
    pad(shifted.getUTCMonth() + 1),
    pad(shifted.getUTCDate()),
    pad(shifted.getUTCHours()),
    pad(shifted.getUTCMinutes()),
    pad(shifted.getUTCSeconds()),
  ];
}

/** ISO 字符串 → 北京时间 `2026-11-03 14:30`。 */
export function formatDateTime(
  iso: string | null | undefined,
  fallback = '—',
): string {
  if (!iso) return fallback;
  const parts = shanghaiParts(iso);
  return parts ? `${parts[0]}-${parts[1]}-${parts[2]} ${parts[3]}:${parts[4]}` : fallback;
}

/** ISO 字符串 → 北京时间 `2026-11-03`。 */
export function formatDate(iso: string | null | undefined, fallback = '—'): string {
  if (!iso) return fallback;
  const parts = shanghaiParts(iso);
  return parts ? `${parts[0]}-${parts[1]}-${parts[2]}` : fallback;
}

/** 数字 → 千分位。非有限数回落到 fallback。 */
export function formatNumber(value: number | null | undefined, fallback = '—'): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return fallback;
  return value.toLocaleString('zh-CN');
}

/**
 * ISO → `11/03 14:30`（北京时间，24 小时制）。同屏比较多个时刻时省略年份。
 *
 * `separator` 只切换日期段分隔符：表格、卡片沿用 `/`，空间紧的横条可用 `-`。
 */
export function formatCompactDateTime(
  iso: string | null | undefined,
  {
    withYear = false,
    separator = '/',
    fallback = '—',
  }: { withYear?: boolean; separator?: '/' | '-'; fallback?: string } = {},
): string {
  if (!iso) return fallback;
  const parts = shanghaiParts(iso);
  if (!parts) return fallback;
  const text = `${withYear ? `${parts[0]}-` : ''}${parts[1]}/${parts[2]} ${parts[3]}:${parts[4]}`;
  return separator === '/' ? text : text.replace(/\//g, separator);
}

/** ISO → `刚刚` / `3 分钟前` / `5 小时前` / `11 月 3 日`。消息列表用相对时间更好读。 */
export function formatRelativeTime(
  iso: string | null | undefined,
  fallback = '',
  now = Date.now(),
): string {
  if (!iso) return fallback;
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return fallback;
  const diff = now - time;
  const minute = 60_000;
  if (diff < minute) return '刚刚';
  if (diff < 60 * minute) return `${Math.floor(diff / minute)} 分钟前`;
  if (diff < 24 * 60 * minute) return `${Math.floor(diff / (60 * minute))} 小时前`;
  const parts = shanghaiParts(new Date(time).toISOString());
  return parts ? `${Number(parts[1])} 月 ${Number(parts[2])} 日` : fallback;
}

/** ISO → `2026年11月03日`（北京时间）。会员到期这类只到日的长格式用它。 */
export function formatLongDate(
  iso: string | null | undefined,
  fallback = '—',
): string {
  if (!iso) return fallback;
  const parts = shanghaiParts(iso);
  return parts ? `${parts[0]}年${parts[1]}月${parts[2]}日` : fallback;
}

/** Date → `14:30:05`（北京时间，24 小时制）。刷新时间戳这类同一会话内的时刻用它。 */
export function formatClock(date: Date | null | undefined, fallback = '—'): string {
  if (!date || Number.isNaN(date.getTime())) return fallback;
  const parts = shanghaiParts(date.toISOString());
  return parts ? `${parts[3]}:${parts[4]}:${parts[5]}` : fallback;
}
