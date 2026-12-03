import { useCallback } from 'react';

/**
 * 保留调用接口，但全局关闭未保存变更拦截。表单离开、关闭抽屉、刷新页面
 * 都直接继续，不再弹出丢弃确认。
 */
export function useUnsavedGuard(_dirty: boolean): void {
  void _dirty;
}

/**
 * 抽屉 / 表单关闭直接放行。
 *
 * 保留这个 hook 的签名，避免各业务表单重复改动；全局不再确认未保存内容。
 */
export function useDiscardConfirm(_dirty: boolean, onDiscard: () => void): () => void {
  return useCallback(onDiscard, [onDiscard]);
}
