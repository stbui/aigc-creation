import { useCallback, useRef, useState } from 'react';
import { useToast } from './hooks';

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
 * 商品写操作的共同骨架：一次只允许一笔在飞 + 成功后刷新列表 + 失败给原因。
 *
 * 新建 / 更新 / 上下架 / 删除四条路径原本是同一段控制流（置忙、调用、toast、
 * reload、释放），各写一份的话「连点会不会重复提交」这类约束迟早分叉。
 *
 * 用 `useRef` 做互斥而不只看 state —— 同一帧内连点两次，`busy` 还没重渲染，
 * 只靠 state 判断会放过第二笔。锁由页面持有一份并注入各写 hook，所以跨路径
 * 也互斥：删除请求在飞时点上架不会并发落库。
 *
 * 返回值告诉调用方这笔有没有真的落下去，便于「成功后才关抽屉」这类收尾。
 */
export function useWriteLock(reload: () => void) {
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
        reload();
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
