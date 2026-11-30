import { ActionButton, TextAreaField } from './components';
import type { ResolveAction } from './useBillingActions';

interface ResolveFormProps {
  action: ResolveAction;
  onActionChange: (action: ResolveAction) => void;
  reason: string;
  onReasonChange: (reason: string) => void;
  /** 依据字段的 aria-label；单条与批量语义不同，分开写清。 */
  reasonLabel: string;
  reasonPlaceholder: string;
  /** 退款警示文案；不传则只在退款动作时给默认提示。 */
  refundWarning?: string;
}

/**
 * 人工核对表单：动作二选一 + 依据输入。
 *
 * 单条与批量用的是同一组动作与同一条铁律 —— 依据必填、退款不可撤销。
 * 两处各写一份的话，「必填」的校验口径迟早分叉，故收成一个受控件；
 * 提交按钮与逐条结果回显留给调用方，因为两者的收尾不同。
 */
export function ResolveForm({
  action,
  onActionChange,
  reason,
  onReasonChange,
  reasonLabel,
  reasonPlaceholder,
  refundWarning = '退款会按预留金额原额退回用户积分，且不可撤销。',
}: ResolveFormProps) {
  return (
    <>
      <div className="flex gap-2">
        <ActionButton
          variant={action === 'settle' ? 'default' : 'secondary'}
          size="sm"
          onClick={() => onActionChange('settle')}
        >
          按现有用量结算
        </ActionButton>
        <ActionButton
          variant={action === 'refund' ? 'destructive' : 'secondary'}
          size="sm"
          onClick={() => onActionChange('refund')}
        >
          全额退款
        </ActionButton>
      </div>
      <TextAreaField
        ariaLabel={reasonLabel}
        aria-required
        value={reason}
        onChange={onReasonChange}
        placeholder={reasonPlaceholder}
        maxLength={500}
        showCount
        rows={3}
        className="mt-2"
      />
      {action === 'refund' && <p className="mt-1 text-xs text-danger-text">{refundWarning}</p>}
    </>
  );
}

/** 依据是否够提交：只去空白，不改写用户输入。 */
export function hasResolveReason(reason: string): boolean {
  return reason.trim().length > 0;
}
