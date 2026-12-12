/** 跨域共用的文本小工具：截断、安全 JSON 解析/序列化、可中断 sleep。 */

/** 按字符数截断，不附加省略号。 */
export function truncate(value: string, max: number): string {
  const text = String(value ?? '');
  return text.length > max ? text.slice(0, max) : text;
}

/** 按字符数截断并附加省略号，用于摘要展示。 */
export function truncateWithEllipsis(value: string, max: number): string {
  const text = String(value ?? '');
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** 安全 JSON 解析：为空或解析失败时返回 fallback。 */
export function safeJsonOr<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** 安全 JSON 解析：只接受对象，失败或非对象时返回 `{}`。 */
export function safeJsonOrObject(value: string | null | undefined): Record<string, unknown> {
  try {
    const parsed = JSON.parse(value || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/** 安全 JSON 序列化：失败时返回空串。 */
export function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return '';
  }
}

/** sleep；`unref: true` 时定时器不阻止进程退出。 */
export function sleep(ms: number, options: { unref?: boolean } = {}): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    if (options.unref) (timer as { unref?: () => void }).unref?.();
  });
}
