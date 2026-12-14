import { useCallback, useRef, useState } from 'react';

import { useToast } from '../providers/ToastProvider';

interface WriteOptions {
  /** 成功文案；不传则不弹（调用方自己给更具体的话术） */
  success?: string;
  /** 失败兜底文案；接口带回的 message 优先 */
  failure: string;
  /** 写成功后的收尾（清 target、关抽屉）；在 reload 之前执行 */
  then?: () => void;
}

/** `useWriteLock` 交出去的执行器：各写 hook 用它包住自己的接口调用。 */
export type WriteRun = (action: () => Promise<unknown>, options: WriteOptions) => Promise<boolean>;

/**
 * 后台写操作的共同骨架：同一时刻只允许一笔在飞 + 可选刷新 + 失败给原因。
 *
 * 新建 / 编辑 / 启停 / 删除 / 批量操作共享同一段控制流（置忙、调用、toast、
 * 收尾、释放）。各域各写一份的话，「连点会不会重复提交」这类约束迟早分叉。
 *
 * 用 `useRef` 做互斥而不只看 state —— 同一帧内连点两次，`busy` 还没重渲染，
 * 只靠 state 判断会放过第二笔。锁由页面持有一份并注入各写 hook，所以跨路径
 * 也互斥：删除请求在飞时点启停不会并发落库。
 *
 * `reload` 可选：分页列表在写成功后刷新最省心；配置页 / 需要更精确收尾的
 * 页面不传，由 `then` 决定刷不刷、刷哪一块，避免统一 reload 盖掉更精确的
 * 收尾。返回值告诉调用方这笔有没有真的落下去，便于「成功后才关抽屉」。
 */
export function useWriteLock(reload?: () => void) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  const run = useCallback<WriteRun>(
    async (action, options) => {
      if (lock.current) return false;
      lock.current = true;
      setBusy(true);
      try {
        await action();
        if (options.success) toast.success(options.success);
        options.then?.();
        reload?.();
        return true;
      } catch (e) {
        toast.error(e instanceof Error ? e.message : options.failure);
        return false;
      } finally {
        lock.current = false;
        setBusy(false);
      }
    },
    [reload, toast],
  );

  return { busy, run };
}
