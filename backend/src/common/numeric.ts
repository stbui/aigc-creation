/** 跨域共用的数值小工具。 */

/** 四舍五入到 4 位小数。 */
export function round4(value: number): number {
  return Math.round(value * 10000) / 10000;
}
