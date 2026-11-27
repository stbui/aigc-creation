import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './components';
import type { AdminTaskRow, TaskActionKind } from './types';
import { shortId } from './utils';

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
        '将真实消耗模型额度',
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
      impact: ['最多新增 N 个任务', '每个任务将真实消耗模型额度'],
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
          选中的<strong>排队中 / 执行中</strong>任务会被终止为失败并立即对用户可见。
          已完成或已终止的行会被跳过。已发出的模型调用仍会跑完并计费，但产出图不再入库。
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

/** 标准 AlertDialog 组合的动作确认；testid 与全站确认弹框保持一致。 */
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
    <AlertDialog
      open
      onOpenChange={(next) => {
        if (!next && !loading) onCancel();
      }}
    >
      <AlertDialogContent data-testid="admin-confirm-action">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div>
              {description}
              <ul className="mt-1.5 list-disc pl-4">
                {impact.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>取消</AlertDialogCancel>
          <AlertDialogAction
            variant={destructive ? 'destructive' : 'default'}
            disabled={loading}
            onClick={(event) => {
              // 请求结束后再由父级关闭，避免加载期间弹框提前消失。
              event.preventDefault();
              onConfirm();
            }}
          >
            {confirmText}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/**
 * 任务删除确认：直接使用标准 `AlertDialog` 组合（radix）——遮罩点击不会误关、
 * Esc 除外，焦点锁在本次删除上。不做任何自定义包装或扩展。
 */
function TaskDeleteDialog({
  open,
  title,
  target,
  note,
  loading,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  target: string;
  note?: string;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !loading) onCancel();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div>
              <p>{target}</p>
              <p>删除后无法恢复；如需保留生成结果，请先下载。</p>
              {note && <p className="text-xs text-muted-foreground">{note}</p>}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>取消</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={loading}
            onClick={(event) => {
              // 请求结束后再由父级关闭，避免加载期间弹框提前消失。
              event.preventDefault();
              onConfirm();
            }}
          >
            确认删除
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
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
        <TaskDeleteDialog
          open
          title="删除任务"
          target={`任务 ${shortId(confirm.task.id)} · ${confirm.task.capabilityName}`}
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
        <TaskDeleteDialog
          open
          title="批量删除任务"
          target={`已选择 ${selectedCount} 个任务。`}
          note="只删除已结束且仍存在的任务；排队中、执行中或已不存在的任务会自动跳过。"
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
                最多新增 {selectedCount} 个任务；重试会真实消耗模型额度，请先确认数量。
              </p>
            </>
          }
          impact={CONFIRM_COPY[batchKind].batch.impact}
        />
      )}
    </>
  );
}
