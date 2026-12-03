import { useEffect, useMemo, useState } from 'react';
import {
  ActionButton,
  Button,
  Dialog,
  DialogContent,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  TextField,
} from './components';
import { useToast, useUnsavedGuard } from './hooks';
import { adminCreditsApi } from './api';
import { useStableIdempotencyKey } from './useStableIdempotencyKey';
import { signed } from './utils';
import type { AdminCreditRow } from './types';

const INLINE_FIELD_CLASS =
  'flex-row items-center gap-2 [&>div:first-child]:w-16 [&>div:first-child]:shrink-0';
const INLINE_FIELD_WITH_HELP_CLASS =
  'grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-2 gap-y-1 [&>div:first-child]:w-auto [&>p]:col-start-2';

function resetForm(setDelta: (value: string) => void, setValidDays: (value: string) => void, setReason: (value: string) => void) {
  setDelta('');
  setValidDays('');
  setReason('');
}

export function CreditAdjustDialog({
  user,
  open,
  onClose,
  onChanged,
}: {
  user: AdminCreditRow | null;
  open: boolean;
  onClose: () => void;
  onChanged: () => void;
}) {
  const toast = useToast();
  const [delta, setDelta] = useState('');
  const [validDays, setValidDays] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const parsedDelta = Number(delta);
  const deltaValid = Number.isInteger(parsedDelta) && parsedDelta !== 0;
  const dirty = Boolean(delta.trim() || validDays.trim() || reason.trim());
  useUnsavedGuard(open && dirty);
  const fingerprint = useMemo(
    () => JSON.stringify({
      userId: user?.userId,
      delta: parsedDelta,
      reason: reason.trim(),
      validDays: validDays.trim() ? Number(validDays) : undefined,
    }),
    [user?.userId, parsedDelta, reason, validDays],
  );
  const idempotencyKey = useStableIdempotencyKey(open, fingerprint);

  useEffect(() => {
    if (!open) resetForm(setDelta, setValidDays, setReason);
  }, [open]);

  if (!user) return null;

  const submit = async () => {
    if (!deltaValid) {
      toast.warning('调整数量必须是非零整数');
      return;
    }
    setBusy(true);
    try {
      const result = await adminCreditsApi.adjust({
        userId: user.userId,
        delta: parsedDelta,
        ...(reason.trim() ? { reason: reason.trim() } : {}),
        ...(validDays.trim() ? { validDays: Number(validDays) } : {}),
        idempotencyKey,
      });
      toast.success(`已调整 ${signed(parsedDelta)} 积分，当前余额 ${result.balance}`);
      resetForm(setDelta, setValidDays, setReason);
      onChanged();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '调整失败');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-[520px]">
        <DialogHeader>
          <DialogTitle>调整积分</DialogTitle>
          <DialogDescription className="sr-only">调整账号的积分数量</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-3">
            <FormField
              label="调整数量"
              htmlFor="credit-delta"
              hint="示例：100 表示增加，-50 表示扣减。"
              className={INLINE_FIELD_WITH_HELP_CLASS}
            >
              <TextField
                value={delta}
                onChange={setDelta}
                placeholder="正数增加，负数扣减"
                inputMode="numeric"
                ariaLabel="调整数量"
              />
            </FormField>
            <FormField
              label="有效天数"
              htmlFor="credit-valid-days"
              hint="示例：30 表示 30 天，留空表示长期有效。"
              className={INLINE_FIELD_WITH_HELP_CLASS}
            >
              <TextField
                value={validDays}
                onChange={setValidDays}
                placeholder="留空 = 永久"
                inputMode="numeric"
                ariaLabel="有效天数"
              />
            </FormField>
          </div>
          <FormField label="备注" htmlFor="credit-reason" className={INLINE_FIELD_CLASS}>
            <TextField value={reason} onChange={setReason} placeholder="选填" ariaLabel="备注" />
          </FormField>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary" disabled={busy}>
              取消
            </Button>
          </DialogClose>
          <Button variant="default" disabled={!deltaValid || busy} onClick={() => void submit()}>
            {busy ? '提交中…' : '提交'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
