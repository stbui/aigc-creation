/**
 * 东八区时间分片。
 *
 * C 端 `lib/format` 与后台 `admin-ui/lib/format` 共用这一份转换：两处各写
 * 固定偏移，改动时容易只改一边。这里显式指定 `Asia/Shanghai`，运行在哪个
 * 时区都输出同一组数字；只取 `formatToParts` 的数值，不依赖 locale 分隔符。
 */

const PARTS_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/** 东八区的 [年, 月, 日, 时, 分, 秒]，已补零。 */
export type ShanghaiParts = [string, string, string, string, string, string];

/** ISO → 东八区各字段；无法解析返回 `null`，由调用方决定兜底文案。 */
export function shanghaiParts(iso: string): ShanghaiParts | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const values: Record<string, string> = {};
  for (const part of PARTS_FORMATTER.formatToParts(date)) {
    if (part.type !== 'literal') values[part.type] = part.value;
  }
  return [values.year, values.month, values.day, values.hour, values.minute, values.second];
}

/**
 * 东八区的 `YYYY-MM-DD`。
 *
 * 下载文件名此前用 `new Date().toISOString().slice(0, 10)`，取的是 UTC 日：
 * 北京时间 00:00–08:00 命名会写成前一天。文件名是用户拿到的产物，按全站口径
 * 取东八区。
 */
export function shanghaiDateStamp(date: Date = new Date()): string {
  const parts = shanghaiParts(date.toISOString());
  return parts ? `${parts[0]}-${parts[1]}-${parts[2]}` : '';
}
