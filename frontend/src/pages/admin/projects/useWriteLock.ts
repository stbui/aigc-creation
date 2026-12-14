/**
 * 写锁统一实现在 `admin-ui/hooks/useWriteLock`。
 *
 * 本文件只保留域内引用路径，避免各页复制同一段互斥 + toast + reload 骨架；
 * 行为（同帧连点只放行一笔、跨写路径互斥）由共享 hook 单点维护。
 */
export { useWriteLock, type WriteRun } from '~/admin-ui/hooks/useWriteLock';
