import { BatchDeleteDialog, ConfirmDialog } from './components';
import type { AdminTaskRow, TaskActionKind } from './types';

type ConfirmKind = Exclude<TaskActionKind, 'delete'>;

/** 确认文案按「动作 × 范围」收拢，单条与批量共用按钮与危险色。 */
const CONFIRM_COPY: Record<
  ConfirmKind,
  {
    confirmText: string;
    destructive: boolean;
    single: { title: string; description: React.ReactNode; impact: string[] };
    batch: { titlePrefix: string; description: React.ReactNode; impact: string[] };
  }
> = {
  retry: {
    confirmText: '确认重试',
    destructive: false,
    single: {
      title: '重试失败任务',
      description: (
        <p>
          将用<strong>原任务的参数与输入素材</strong>新建一个任务并重新执行，原任务与其记录保留。
        </p>
      ),
      impact: [
        '新增 1 个任务，原任务记录不变',
        '将真实消耗平台模型额度，不扣用户积分',
        '用户端历史页会出现一条新记录',
      ],
    },
    batch: {
      titlePrefix: '批量重试',
      description: (
        <p>
          将为每个<strong>失败</strong>任务用原参数新建一个任务。非失败状态的行会被跳过，
          原因会在结果里逐条列出。
        </p>
      ),
      impact: ['最多新增 N 个任务', '每个任务将真实消耗平台模型额度，不扣用户积分'],
    },
  },
  cancel: {
    confirmText: '确认终止',
    destructive: true,
    single: {
      title: '终止任务',
      description: (
        <p>
          任务将被终止为失败，用户端立即看到失败状态。
          <strong>已发出的模型调用仍会跑完并计费</strong>，但产出图不会再入库。
        </p>
      ),
      impact: [
        '任务状态变为失败，用户端立即可见',
        '若产出已入库，该产出图不再展示',
        '不可撤销（需重新发起生成）',
      ],
    },
    batch: {
      titlePrefix: '批量终止',
      description: (
        <p>
          选中的<strong>排队中 / 进行中</strong>任务会被取消并立即对用户可见。
          已完成或已取消的任务会被跳过。已发出的模型调用仍会完成并计费，但生成图片不再入库。
        </p>
      ),
      impact: ['目标任务状态变为失败', '不可撤销（需重新发起生成）'],
    },
  },
};

interface TaskActionDialogsProps {
  confirm: { kind: TaskActionKind; task: AdminTaskRow } | null;
  batchKind: TaskActionKind | null;
  selectedCount: number;
  busy: boolean;
  onCloseConfirm: () => void;
  onCloseBatch: () => void;
  onConfirm: () => Promise<void>;
  onRunBatch: (kind: TaskActionKind) => Promise<void>;
}

/** 动作确认弹框；testid 与全站确认弹框保持一致。 */
function ActionConfirm({
  title,
  confirmText,
  destructive,
  description,
  impact,
  onCancel,
  onConfirm,
  loading,
}: {
  title: string;
  confirmText: string;
  destructive: boolean;
  description: React.ReactNode;
  impact: string[];
  onCancel: () => void;
  onConfirm: () => void;
  loading: boolean;
}) {
  return (
    <ConfirmDialog
      open
      testId="admin-confirm-action"
      title={title}
      description={description}
      body={
        <ul className="list-disc pl-4">
          {impact.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      }
      confirmText={confirmText}
      danger={destructive}
      loading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}

/** 任务单条动作与批量动作的确认弹框。 */
export function TaskActionDialogs({
  confirm,
  batchKind,
  selectedCount,
  busy,
  onCloseConfirm,
  onCloseBatch,
  onConfirm,
  onRunBatch,
}: TaskActionDialogsProps) {
  return (
    <>
      {confirm?.kind === 'delete' && (
        <ConfirmDialog
          open
          testId="admin-delete-dialog"
          title="删除"
          description="删除后无法恢复。"
          confirmText="删除"
          danger
          loading={busy}
          onCancel={onCloseConfirm}
          onConfirm={() => void onConfirm()}
        />
      )}

      {confirm && confirm.kind !== 'delete' && (
        <ActionConfirm
          title={CONFIRM_COPY[confirm.kind].single.title}
          confirmText={CONFIRM_COPY[confirm.kind].confirmText}
          destructive={CONFIRM_COPY[confirm.kind].destructive}
          loading={busy}
          onCancel={onCloseConfirm}
          onConfirm={() => void onConfirm()}
          description={CONFIRM_COPY[confirm.kind].single.description}
          impact={CONFIRM_COPY[confirm.kind].single.impact}
        />
      )}

      {/* 批量重试 / 终止 / 删除：一次作用于 N 条，更需要理由留痕。 */}
      {batchKind === 'delete' && (
        <BatchDeleteDialog
          open
          testId="admin-delete-dialog"
          count={selectedCount}
          loading={busy}
          onCancel={onCloseBatch}
          onConfirm={() => void onRunBatch(batchKind)}
        />
      )}

      {batchKind && batchKind !== 'delete' && (
        <ActionConfirm
          title={`${CONFIRM_COPY[batchKind].batch.titlePrefix} ${selectedCount} 个任务`}
          confirmText={CONFIRM_COPY[batchKind].confirmText}
          destructive={CONFIRM_COPY[batchKind].destructive}
          loading={busy}
          onCancel={onCloseBatch}
          onConfirm={() => void onRunBatch(batchKind)}
          description={
            <>
              {CONFIRM_COPY[batchKind].batch.description}
              <p className="text-muted-foreground">
                最多新增 {selectedCount} 个任务；重试会真实消耗平台模型额度（不扣用户积分），
                生成账单结果不明或 42206 的任务会被跳过，请先核对数量。
              </p>
            </>
          }
          impact={CONFIRM_COPY[batchKind].batch.impact}
        />
      )}
    </>
  );
}
