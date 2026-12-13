import { useState, type PropsWithChildren } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { createQueryClient } from '../lib/query-client';

/**
 * 测试用 react-query 上下文。
 *
 * 每个 wrapper 持有自己的 client，用例之间不共享缓存；重试与线上默认一致
 * 关闭，避免等待重试把用例拖到超时。
 */
export function TestQueryProvider({ children }: PropsWithChildren) {
  const [client] = useState(createQueryClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
