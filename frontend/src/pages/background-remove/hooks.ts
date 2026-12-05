/**
 * 一键抠图页面的 hooks —— 目录内文件的唯一 hooks 入口。
 *
 * 约定: `background-remove/` 下的文件不从 `src/hooks` / `src/context` 直接取 hook,
 * 一律经由本文件 —— 目录内新增通用 hook 时在这里补一行 re-export。
 */

/** 任务提交 / 结果状态 (能力固定为 matting) */
export { useToolTask } from '../../hooks/useToolTask';
/** 图片位状态 (上传 / 替换 / 素材库 / 手机上传) */
export { useToolUploadSlots } from '../../hooks/useToolUploadSlots';
/** 能力运行时状态 (下线 / 无可用线路时拦截提交) */
export { useCapabilityRuntime } from '../../hooks/useCapabilityRuntime';
/** 能力定价: 0 元档展示「限时免费」 */
export { useCreditCost, useCreditLabel } from '../../hooks/useCreditLabel';
/** 登录态 */
export { useAuth } from '../../context/AuthContext';
/** 全局反馈 (message) */
export { useApp } from '../../ui';
