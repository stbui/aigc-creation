/**
 * 生成结果领域类型。
 *
 * `ToolResult` 定义在 `components/toolShellTypes.ts`，是壳契约的一部分。这里给出
 * **领域侧**的同构视图：页面与 adapter 先归一化到本层字段，再由壳适配成
 * `ToolResult`（字段名相同，故意保持同构，迁移时零映射成本）。
 *
 * 依赖方向：不 import `components/**`。
 */

import type { MediaCompare, MediaRef } from '../media/types';

/** 单个产出：状态 + 可渲染媒体 + 错误码。 */
export interface GenerationResult {
  state: 'succeeded' | 'failed' | 'cancelled' | 'timed_out';
  /** 主产出；失败 / 取消 / 超时时为空 */
  media?: MediaRef;
  /** 全部产出（多图能力）；单图时长度 1 */
  outputs: MediaRef[];
  errorCode?: string | null;
}

/** 结果比较视图（原图 / 结果），供结果卡的原图对比块消费 */
export type ResultCompare = MediaCompare;

/**
 * 结果标签：`resultTag` / 结果卡角标的值来源。
 *
 * 只是类型别名，但把「页面拼出来的短标签」与「错误码」区分开，避免把
 * 参数描述塞进 badge。
 */
export type ResultTag = string | undefined;
