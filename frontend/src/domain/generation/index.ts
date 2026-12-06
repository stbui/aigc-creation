/**
 * 生成 / 任务领域入口。
 */
export type { GenerationResult, ResultCompare, ResultTag } from './types';
export { isRenderable, resultCompareOf, resultLikeOf } from './results';
export type { ResultLike } from './results';
export {
  canTransition,
  isTerminal,
  stateOfPollTimeout,
  stateOfTaskStatus,
  TERMINAL_STATES,
  transitionTable,
} from './taskState';
export type { GenerationState } from './taskState';
