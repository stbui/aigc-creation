/**
 * 后台列表的日期快捷筛选（全部日期 / 今天 / 昨天 / 近 7 天 / 近 30 天）。
 *
 * 2026-12-13 抽取。此前 9 个列表页各写一份同名的 `DATE_PRESET_OPTIONS` 与
 * `dateRangeForPreset`，改一处文案或补一个档位要改 9 个文件，漏改的页面
 * 与其它页面行为分叉且看不出来。
 *
 * 取日按浏览器本地时区（`date-fns` 的 `format`），与抽取前逐字一致：
 * 这些值原样作为查询参数发给后端，后端按 `Asia/Shanghai` 解释，运营在本机
 * 时区与北京一致时两边看到的是同一天。
 */

import { format, subDays } from 'date-fns';

/** 分段控件里表示「不限日期」的哨兵值，不能与任何合法日期串冲突。 */
export const ALL_DATE_VALUE = '__all_dates__';

export interface DatePresetOption {
  value: string;
  label: string;
}

export const DATE_PRESET_OPTIONS: DatePresetOption[] = [
  { value: ALL_DATE_VALUE, label: '全部日期' },
  { value: 'today', label: '今天' },
  { value: 'yesterday', label: '昨天' },
  { value: 'last7', label: '近 7 天' },
  { value: 'last30', label: '近 30 天' },
];

/** `YYYY-MM-DD`。 */
export function dateValue(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

/** 预设值 → 查询区间；`全部日期` 与未知值返回 `null`，由调用方清空区间。 */
export function dateRangeForPreset(
  value: string,
  now = new Date(),
): { from: string; to: string } | null {
  const today = dateValue(now);
  if (value === 'today') return { from: today, to: today };
  if (value === 'yesterday') {
    const day = dateValue(subDays(now, 1));
    return { from: day, to: day };
  }
  if (value === 'last7') return { from: dateValue(subDays(now, 6)), to: today };
  if (value === 'last30') return { from: dateValue(subDays(now, 29)), to: today };
  return null;
}

/** 当前区间命中的预设；没命中任何档位返回空串（分段控件不高亮）。 */
export function activeDatePreset(from: string, to: string, now = new Date()): string {
  if (!from && !to) return ALL_DATE_VALUE;
  return (
    DATE_PRESET_OPTIONS.find((option) => {
      const range = dateRangeForPreset(option.value, now);
      return range?.from === from && range.to === to;
    })?.value ?? ''
  );
}
