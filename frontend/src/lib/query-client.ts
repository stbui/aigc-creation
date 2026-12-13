import { QueryClient } from '@tanstack/react-query';

/**
 * react-query 客户端工厂。
 *
 * 默认不自动重试：后台读接口失败一律在页面上给错误态与「重试」入口
 * （`StaleError` / 列表的 error 分支），自动重试只会把失败时序拉长，
 * 点重试的人几秒后看到的还是同一个错误。
 *
 * 窗口聚焦不重取：后台常在两行数字之间人工比对，切回标签页就刷新会让
 * 正在核对的数据对不上。刷新走页面按钮或写操作后的失效。
 */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        refetchOnWindowFocus: false,
        staleTime: 0,
      },
    },
  });
}

/** 应用级单例；测试各自经 `createQueryClient()` 建独立实例，不共享缓存。 */
export const queryClient = createQueryClient();
