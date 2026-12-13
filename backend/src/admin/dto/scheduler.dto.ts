import { IsIn } from 'class-validator';

/**
 * 允许手动触发的任务 —— 只开放幂等且低风险的,备份/清理不在此列。
 *
 * `task-recover` 也在白名单里: 它把心跳超时的 running 任务判失败并退款,
 * 两条路径都以条件更新抢占, 重复触发不会重复退款, 排在人工排障时的第一选择。
 */
export const MANUALLY_RUNNABLE = [
  'order-expire',
  'credit-expire',
  'membership',
  'task-recover',
];

/** 手动触发入参。白名单校验放 DTO, controller 不再内联判断 */
export class RunSchedulerQueryDto {
  @IsIn(MANUALLY_RUNNABLE, {
    message: `不支持手动触发: task 只支持 ${MANUALLY_RUNNABLE.join(' / ')}`,
  })
  task!: string;
}
