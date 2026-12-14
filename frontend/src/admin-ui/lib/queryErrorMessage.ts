/**
 * react-query 的错误是 `unknown`；页面只需要一段可展示的文案。
 *
 * 后台列表 / 详情统一从这里取，避免每个域的 `utils.ts` 各抄一份、失败兜底
 * 文案的取舍在各页之间漂移。无错误返回 `null`（页面据此决定是否渲染错误条）。
 */
export function queryErrorMessage(error: unknown, fallback: string): string | null {
  if (!error) return null;
  return error instanceof Error ? error.message : fallback;
}
