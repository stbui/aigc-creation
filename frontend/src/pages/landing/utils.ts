/**
 * 营销首页的纯函数与外部工具入口 —— 目录内文件的唯一外部工具来源。
 *
 * 约定: `landing/` 下的文件不从 `src/lib` 直接取东西, 一律经由本文件 ——
 * 目录内新增外部工具引用时在这里补一行 re-export。
 */

/** 能力运行时可见性判定 (运营下线的整块入口不再展示) */
export { isCapabilityVisible } from '../../lib/capabilities';