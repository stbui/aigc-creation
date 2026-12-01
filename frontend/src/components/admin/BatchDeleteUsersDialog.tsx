import { DeleteUsersConfirmDialog } from './DeleteUsersConfirmDialog';

/**
 * 批量注销（删除）用户的确认内容 —— 用户管理页与积分账本页共用。
 *
 * 放在 `components/admin` 而不是任一页面目录：两处删的是同一种对象、走同一个
 * 接口（`POST /admin/users/batch` 的 `action=delete`），复制一份就会出现
 * 「一边改了口径、另一边没有」的分叉。弹框形态统一由
 * `DeleteUsersConfirmDialog` 提供，这里只负责聚合影响量与目标清单。
 *
 * ## 确认方式
 *
 * 按 `docs/admin-detailed-design.md` 0.6：写明影响量、不要求键入确认词、不要求
 * 填写业务原因。数量只出现在标题中，正文只保留影响范围；不在弹框展示具体账号
 * 信息。服务端仍校验约定的 `confirm` 值，由调用方固定传入，防止绕过界面直接调接口。
 */

/** 服务端约定的确认词（调用方固定传入）与批量删除单次上限 */
export const BATCH_DELETE_CONFIRM = '删除';
export const BATCH_DELETE_LIMIT = 20;

/**
 * 删除目标的最小形状。
 *
 * 计数是可选的：用户管理页的列表行带项目/任务/素材数，积分账本页的行没有
 * （它的行是积分账户，不是用户档案），此时由调用方给 `clearedNote` 说明
 * 「这次删掉的是什么」。
 */
export interface BatchDeleteTarget {
  id: string;
  email: string;
  projectCount?: number;
  taskCount?: number;
  assetCount?: number;
}

export function BatchDeleteUsersDialog({
  targets,
  clearedNote,
  loading,
  onCancel,
  onConfirm,
  mode = 'soft',
  showImpact = true,
}: {
  targets: BatchDeleteTarget[];
  /** 没有计数时展示的影响范围说明 */
  clearedNote?: string;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  /** 积分账本等场景不展示重复的影响范围 */
  showImpact?: boolean;
  /**
   * `soft`：注销（匿名化，不可恢复但资金记录保留）。
   * `purge`：物理清除已注销账号；有资金记录的账号会被拒绝并原样保留。
   */
  mode?: 'soft' | 'purge';
}) {
  const purging = mode === 'purge';
  const hasCounts = targets.some(
    (target) => target.projectCount !== undefined && target.assetCount !== undefined,
  );
  const cleared = targets.reduce(
    (sum, target) => ({
      projects: sum.projects + (target.projectCount ?? 0),
      tasks: sum.tasks + (target.taskCount ?? 0),
      assets: sum.assets + (target.assetCount ?? 0),
    }),
    { projects: 0, tasks: 0, assets: 0 },
  );

  const overLimit = targets.length > BATCH_DELETE_LIMIT;
  return (
    <DeleteUsersConfirmDialog
      testId="admin-batch-delete-dialog"
      title={
        purging
          ? `删除 ${targets.length} 个已注销账号`
          : `注销 ${targets.length} 个账号`
      }
      description={
        purging ? (
          <p>删除后，账号无法恢复；账号及残留数据将被清除，含订单或流水的账号保留。</p>
        ) : (
          <p>注销后，账号无法恢复；关联作品、任务、素材和积分将被清除，资金记录保留。</p>
        )
      }
      confirmText={
        loading
          ? purging
            ? '删除中…'
            : '注销中…'
          : purging
            ? '删除'
            : '注销'
      }
      loading={loading}
      confirmDisabled={overLimit}
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      {(showImpact || overLimit) && (
        <div className="flex flex-col gap-1.5">
          {showImpact && (
            <div className="text-muted-foreground tabular-nums">
              {hasCounts
                ? `项目 ${cleared.projects} · 任务 ${cleared.tasks} · 素材 ${cleared.assets}`
                : (clearedNote ?? (purging ? '账号残留数据' : '作品、任务、素材、积分批次'))}
            </div>
          )}
          {overLimit && (
            <p className="text-destructive">
              单次最多{purging ? '删除' : '注销'} {BATCH_DELETE_LIMIT} 个账号，请分批操作。
            </p>
          )}
        </div>
      )}
    </DeleteUsersConfirmDialog>
  );
}
