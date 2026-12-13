import { getToken } from './auth';
import { API_ROOT, extractErrorMessage } from './http';

/**
 * 请求辅助：查询串拼装与文件下载。
 *
 * 从 `api.ts` 拆出，与 `request` / `ApiError` 同属传输层公共设施；
 * 各域接口模块直接从这里取件。
 */

/**
 * 把对象拼成 query string, 空值一律跳过 (空串会让后端把筛选条件当成"等于空")。
 *
 * 用泛型约束而非 `Record<...>`: 各查询条件以 `interface` 声明, 而 interface 不会
 * 生成隐式索引签名, 收窄成 Record 会把它们全部挡在门外 (见 `AdminApiLogQuery`)。
 */
export function toQuery<T extends object>(params: T): string {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  });
  return qs.toString() ? `?${qs.toString()}` : '';
}

/**
 * CSV 下载。
 *
 * 独立于 request(): 响应体是 text/csv 而非信封 JSON, 走剥壳逻辑会得到
 * `[object Object]` 或直接抛错。后端已用 @Res() 绕过 ResponseInterceptor,
 * 这里必须同样绕开 unwrapEnvelope。
 *
 * 失败时后端仍返回 JSON 错误体 (权限不足 / 参数非法), 所以先按状态码分流
 * 再决定按 JSON 还是按 blob 读 —— 反过来的话, 一次 403 会存下一个 0 字节文件。
 */
export async function downloadCsv(
  path: string,
  filename?: string,
): Promise<{ truncated: boolean; total: number; limit: number }> {
  const res = await fetch(`${API_ROOT}${path}`, {
    headers: { Authorization: `Bearer ${getToken() ?? ''}` },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(extractErrorMessage(body, '导出失败'));
  }
  // 后端在截断时通过响应头告知真实总数；浏览器下载 API 读不到响应体元数据，
  // 只能由这里把头上抛给调用方做提示。
  const exportMeta = {
    truncated: res.headers.get('X-Export-Truncated') === '1',
    total: Number(res.headers.get('X-Export-Total') ?? 0),
    limit: Number(res.headers.get('X-Export-Limit') ?? 0),
  };
  // 文件名以后端 Content-Disposition 为准, 没给才用调用方兜底。
  // 优先 filename*=UTF-8''...（RFC 5987，中文文件名正确解码），再退回 ASCII filename。
  const disposition = res.headers.get('Content-Disposition') ?? '';
  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
  const asciiMatch = /filename="?([^";]+)"?/i.exec(disposition);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = utf8Match
    ? decodeURIComponent(utf8Match[1])
    : (asciiMatch?.[1] ?? filename ?? 'export.csv');
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return exportMeta;
}

/**
 * 带鉴权的通用文件下载（二进制附件）。
 *
 * 与 `downloadCsv` 的分工：这里不读导出截断头、也不从 Content-Disposition 猜
 * 文件名 —— 备份包这类响应没有那些语义，文件名由调用方给。同样绕开
 * `unwrapEnvelope`：响应体是二进制，按 JSON 解析会损坏内容。
 */
export async function downloadFile(path: string, filename: string): Promise<void> {
  const res = await fetch(`${API_ROOT}${path}`, {
    headers: { Authorization: `Bearer ${getToken() ?? ''}` },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(extractErrorMessage(body, '下载失败'));
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  // 立即 revoke 会让部分浏览器下载中断, 延迟释放
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * 带鉴权打开 HTML 文档 (发票预览 / 打印)。
 *
 * 不能直接用 `<a href>`: 发票文件接口要求 Authorization 头, 浏览器新开
 * 标签页不会带上它, 结果是 401 被当成「链接失效」。故先用 fetch 取回
 * Blob 再打开 blob: URL —— 代价是地址栏看不到真实路径, 换来的是可打印。
 */
export async function openHtmlDocument(path: string): Promise<void> {
  const res = await fetch(`${API_ROOT}${path}`, {
    headers: { Authorization: `Bearer ${getToken() ?? ''}` },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(extractErrorMessage(body, '打开失败'));
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener');
  // 打印/预览可能持续一段时间, 60s 后再回收, 过早回收会让新窗口空白
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
