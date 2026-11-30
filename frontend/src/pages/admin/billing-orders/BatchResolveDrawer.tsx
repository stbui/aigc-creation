import {
  ActionButton,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerRoot,
  DrawerTitle,
  Notice,
} from './components';
import { ResolveForm, hasResolveReason } from './ResolveForm';
import type { ResolveAction } from './useBillingActions';

interface BatchResolveDrawerProps {
  open: boolean;
  count: number;
  action: ResolveAction;
  onActionChange: (action: ResolveAction) => void;
  reason: string;
  onReasonChange: (reason: string) => void;
  busy: boolean;
  results: Array<{ id: string; ok: boolean; error?: string }> | null;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * 批量核对：逐条独立处置，单条失败不影响其余，结果逐条回显。
 *
 * 动作与依据表单与单条核对共用 `ResolveForm`；差别只在收尾 —— 这里成功后
 * 不关抽屉而是留下逐条结果，让运营看清哪几条失败再去重试。
 */
export function BatchResolveDrawer({
  open,
  count,
  action,
  onActionChange,
  reason,
  onReasonChange,
  busy,
  results,
  onClose,
  onConfirm,
}: BatchResolveDrawerProps) {
  const canSubmit = hasResolveReason(reason);
  const hasFailure = Boolean(results?.some((item) => !item.ok));

  return (
    <DrawerRoot
      open={open}
      direction="right"
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>批量核对账单</DrawerTitle>
          <DrawerDescription>
            已选 {count} 条。逐条独立处置，单条失败不影响其余。
          </DrawerDescription>
        </DrawerHeader>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
          <div className="flex flex-col gap-3">
            <ResolveForm
              action={action}
              onActionChange={onActionChange}
              reason={reason}
              onReasonChange={onReasonChange}
              reasonLabel="批量核对依据"
              reasonPlaceholder="填写本批账单共同的核对依据、渠道回执或工单号（必填）"
              refundWarning="退款会按各条预留金额原额退回用户积分，且不可撤销。"
            />
            <p className="text-xs text-muted-foreground">
              本批成功条目会写入同一个核对批次号，便于后续追溯；单条失败不影响其它账单。
            </p>
            {results && (
              <Notice tone={hasFailure ? 'warn' : 'info'} title="处理结果">
                <ul className="flex flex-col gap-1 text-xs">
                  {results.map((item) => (
                    <li key={item.id} className="font-mono">
                      {item.ok ? '✓' : '✗'} {item.id}
                      {item.error ? ` — ${item.error}` : ''}
                    </li>
                  ))}
                </ul>
              </Notice>
            )}
          </div>
        </div>

        <DrawerFooter>
          <ActionButton variant="secondary" size="sm" onClick={onClose} disabled={busy}>
            关闭
          </ActionButton>
          <ActionButton
            variant="default"
            size="sm"
            disabled={busy || count === 0 || !canSubmit}
            onClick={onConfirm}
          >
            {busy ? '处理中…' : action === 'refund' ? '确认批量退款' : '确认批量结算'}
          </ActionButton>
        </DrawerFooter>
      </DrawerContent>
    </DrawerRoot>
  );
}
