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
 * 限时活动写操作的共同骨架：一次只允许一笔在飞 + 失败给原因。
 *
 * 新建 / 编辑 / 启停 / 删除是四条独立路径，却共享同一段控制流（置忙、调用、
 * toast、释放）。用 `useRef` 做互斥而不只看 state：同一帧内连点两次，`busy`
 * 还没重渲染，只靠 state 判断会放过第二笔 —— 重复创建或重复删除一次就是事故。
 * 锁由页面持有一份并注入各写 hook，所以跨路径也互斥。
 *
 * 这里刻意**不**在成功后 reload：调用方（`useList`）持有列表数据，写成功后
 * 需要按业务口径决定刷不刷（如启停只改状态、删除要移除行），统一 reload 反而
 * 盖掉更精确的收尾。`then` 留给调用方做收尾。
 */
export function useWriteLock() {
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
        return true;
      } catch (e) {
        toast.error(e instanceof Error ? e.message : options.failure);
        return false;
      } finally {
        lock.current = false;
        setBusy(false);
      }
    },
    [toast],
  );

  return { busy, run };
}
