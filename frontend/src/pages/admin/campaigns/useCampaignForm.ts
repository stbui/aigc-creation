import { useCallback, useState } from 'react';
import { useAdminForm, useAdminSubmit, useUnsavedGuard } from './hooks';
import { campaignFormSchema, parseCampaignTime, type FormState } from './constants';
import { emptyForm, toCampaignPayload, toLocalInput } from './utils';
import type { AdminCampaign } from './types';
import type { WriteRun } from './useWriteLock';
import { useCreate } from './useCreate';
import { useUpdate } from './useUpdate';

/**
 * 新建 / 编辑共用的活动表单。
 *
 * 表单状态由 react-hook-form 持有：抽屉常驻不卸载，`useAdminForm` 在打开与
 * 切换记录时 `reset`。回填走 `toLocalInput`（时间）与字符串金额，提交走
 * `toCampaignPayload`：面额单位随类型而变（限时价是元 → 分），换算只在提交处
 * 发生 —— 草稿里始终是用户输入态。
 *
 * 校验在 `campaignFormSchema`（只校验当前类型可见的字段），错误按字段落到
 * 控件下方。`startAtRaw` / `endAtRaw` 保留原始 ISO：用户没动时间输入就原样
 * 提交，避免编辑一次把秒/毫秒截断。
 */
export function useCampaignForm({
  run,
  onSaved,
}: {
  run: WriteRun;
  /** 保存后刷新列表；写锁已带 reload 的页面可省略 */
  onSaved?: () => void | Promise<void>;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCampaign | null>(null);
  const [busy, setBusy] = useState(false);

  const createHook = useCreate(run);
  const updateHook = useUpdate(run);

  const form = useAdminForm<FormState>({
    schema: campaignFormSchema(),
    values: editing ? toDraftForForm(editing) : emptyForm(),
    recordKey: editing?.id ?? 'new',
    open: formOpen,
  });

  const dirty = formOpen && form.formState.isDirty;
  useUnsavedGuard(Boolean(dirty));

  const openCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);

  const openEdit = useCallback((campaign: AdminCampaign) => {
    setEditing(campaign);
    setFormOpen(true);
  }, []);

  const close = useCallback(() => setFormOpen(false), []);

  const submit = useAdminSubmit<FormState, unknown>({
    form,
    submit: async (values) => {
      if (busy) return null;
      setBusy(true);
      try {
        const payload = toCampaignPayload(values);
        return editing
          ? await updateHook.update(editing.id, payload)
          : await createHook.create(payload);
      } finally {
        setBusy(false);
      }
    },
    onDone: async () => {
      close();
      await onSaved?.();
    },
  });

  return {
    form,
    formOpen,
    editing,
    busy,
    dirty,
    openCreate,
    openEdit,
    close,
    submit,
  };
}

function toDraftForForm(campaign: AdminCampaign): FormState {
  const p = campaign.payload ?? {};
  return {
    name: campaign.name,
    type: campaign.type,
    startAt: toLocalInput(campaign.startAt),
    endAt: toLocalInput(campaign.endAt),
    startAtRaw: campaign.startAt,
    endAtRaw: campaign.endAt,
    status: campaign.status,
    onlyNewUsers: !!campaign.audience?.onlyNewUsers,
    productId: p.productId ?? '',
    // 表单内统一存「元」，提交时再换算成分 —— 避免编辑回填后又乘一次 100
    priceCents: p.priceCents !== undefined ? String(p.priceCents / 100) : '',
    capabilityIds: (p.capabilityIds ?? []).join(','),
    title: p.title ?? '',
    body: p.body ?? '',
    ctaText: p.ctaText ?? '',
    ctaUrl: p.ctaUrl ?? '',
  };
}

// `parseCampaignTime` 被 schema 与 payload 共用；这里转出给测试与页面复用同一口径。
export { parseCampaignTime };
