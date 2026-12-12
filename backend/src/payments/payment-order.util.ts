/**
 * 落库前截断渠道错误/报文，避免 `lastError` 与 Payment.message 无限增长。
 *
 * 实现已收敛到 `src/common/text.ts` 的 `truncate`，本文件仅保留转发导出，
 * 让存量调用方（payment-intent / payment-order-lifecycle / payment-query）
 * 无需改 import。新代码请直接 import `truncate` from `../common/text`。
 */
export { truncate } from '../common/text';
