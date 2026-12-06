/**
 * 生成 / 任务领域的**状态机**与转移表。
 *
 * 目的不是替换 `useToolTask`，而是把它里面「隐式」的生命周期写下来，让页面
 * 与后续 controller 用同一份判据：什么能从什么走到什么、哪一步不能回写。
 *
 * 依据（现行契约，不改）：
 *   - 任务状态只有 `queued | running | succeeded | failed | cancelled`
 *     （`frontend/src/types/api.d.ts` 的 `TaskStatus`）；
 *   - 前端额外的 `timed_out` 是**轮询窗口耗尽**，不是后端状态
 *     （`frontend/src/lib/poll.ts` 的 `POLL_TIMEOUT` 分支）；
 *   - `submission_unknown` 是「已可能建单但没拿到 taskId」的网络结果不明，
 *     只能用原幂等键恢复，不能重建任务（`hooks/useToolTask.ts` 的
 *     `pendingRequest` 与 `ApiError` 分支）。
 *
 * 依赖方向：本文件不 import React、`lib/api`、`types/api`。
 */

/** 页面级生成状态。 */
export type GenerationState =
  | 'idle'
  | 'validating'
  | 'uploading'
  | 'ready'
  | 'submitting'
  | 'submission_unknown'
  | 'queued'
  | 'running'
  | 'succeeded'
  | 'failed'
  | 'cancelled'
  | 'timed_out';

/** 终态：不再接受轮询回写，只能 reset 或发起新一轮。 */
export const TERMINAL_STATES: readonly GenerationState[] = [
  'succeeded',
  'failed',
  'cancelled',
  'timed_out',
];

export function isTerminal(state: GenerationState): boolean {
  return TERMINAL_STATES.includes(state);
}

/**
 * 合法转移表。
 *
 * 刻意**不包含** `succeeded -> running` 这类逆向边：轮询迟到的旧响应不能
 * 把已展示的结果退回生成中。`reset` 是唯一回到 `idle` 的入口。
 *
 * `timed_out` 有且只有两条入边：`queued` / `running` → `timed_out`。它不来自
 * 后端状态，而是轮询窗口耗尽（`lib/poll.ts` 的 `POLL_TIMEOUT`），因此只能从
 * 「已提交且任务句柄在手」的两个在途状态进入；未提交、结果不明或任何终态都
 * 不能进入超时。进入后与其它终态一致，只允许回到 `idle` / `ready`。
 */
const TRANSITIONS: Record<GenerationState, readonly GenerationState[]> = {
  idle: ['validating', 'uploading', 'ready'],
  validating: ['ready', 'failed', 'idle'],
  uploading: ['ready', 'validating', 'failed', 'idle'],
  ready: ['submitting', 'uploading', 'validating', 'idle'],
  submitting: ['queued', 'running', 'submission_unknown', 'failed'],
  submission_unknown: ['queued', 'running', 'failed', 'idle'],
  queued: ['running', 'succeeded', 'failed', 'cancelled', 'timed_out'],
  running: ['succeeded', 'failed', 'cancelled', 'timed_out'],
  succeeded: ['idle', 'ready'],
  failed: ['idle', 'ready'],
  cancelled: ['idle', 'ready'],
  timed_out: ['idle', 'ready'],
};

/** `from -> to` 是否合法。终态只允许回到 `idle` / `ready`。 */
export function canTransition(from: GenerationState, to: GenerationState): boolean {
  return TRANSITIONS[from].includes(to);
}

/** 列表形式的转移表，供测试与文档逐条对账。 */
export function transitionTable(): ReadonlyArray<
  readonly [GenerationState, readonly GenerationState[]]
> {
  return Object.entries(TRANSITIONS) as ReadonlyArray<
    readonly [GenerationState, readonly GenerationState[]]
  >;
}

/**
 * 后端任务状态 → 前端状态。
 *
 * `cancelled` 必须单独映射，不能并进 `timed_out`：后台终止与轮询超时对用户
 * 的解释、对账单的处置完全不同（见 `lib/poll.ts` 的 cancelled 终态分支）。
 */
export function stateOfTaskStatus(status: string): GenerationState {
  switch (status) {
    case 'queued':
      return 'queued';
    case 'running':
      return 'running';
    case 'succeeded':
      return 'succeeded';
    case 'failed':
      return 'failed';
    case 'cancelled':
      return 'cancelled';
    default:
      // 未知状态按失败处理：继续等待只会把真实原因拖成前端超时。
      return 'failed';
  }
}

/**
 * 轮询窗口耗尽（不是后端状态）→ 前端终态。
 *
 * 单独成函数是为了让「超时」与「后端 cancelled」在调用点无法互相顶替：
 * 前者没有账单侧处置，后者要走 canceled 语义。
 */
export function stateOfPollTimeout(): GenerationState {
  return 'timed_out';
}
