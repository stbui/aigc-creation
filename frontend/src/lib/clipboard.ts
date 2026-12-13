/**
 * 剪贴板写入的唯一入口。
 *
 * 直接调 `navigator.clipboard.writeText` 在两种常见环境里会失败：局域网
 * http（非安全上下文）与用户拒绝授权。`copy-to-clipboard` 在安全上下文下
 * 走异步 Clipboard API，否则退回 `execCommand('copy')`，统一以布尔值回报
 * 结果，不再抛错 —— 调用方只需要决定提示文案。
 *
 * 库内置的 `prompt` 兜底保持关闭：同一个失败在不同场景要回显的内容不同
 * （邀请链接、临时密码、任务 ID），由调用方自己给出文案。
 */
import copy from 'copy-to-clipboard';

/** 写入剪贴板，返回是否成功（不抛错）。 */
export function copyText(text: string): Promise<boolean> {
  return copy(text);
}
