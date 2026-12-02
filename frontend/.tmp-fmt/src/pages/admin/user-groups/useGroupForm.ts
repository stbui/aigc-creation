import { useCallback, useState } from 'react';
import { useUnsavedGuard } from './hooks';
import { EMPTY_DRAFT, type GroupDraft, type OverrideDraft } from './constants';
import { buildGroupPayload, toDraft } from './utils';
import type { UserGroupView } from './types';

/**
 * 新建 / 编辑共用的分组表单草稿状态机。
 *
 * 草稿与「基线」各存一份：`dirty` 由两者比对得出，`FormDrawer` 靠它决定关闭
 * 要不要二次确认。校验在 `buildGroupPayload` 集中返回首条错误文案，本状态机
 * 只做受控输入。`code` 创建后不可改 —— 编辑态由表单抽屉隐藏券码输入框。
 */
export function useGroupForm() {
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<UserGroupView | null>(null);
  const [draft, setDraft] = useState<GroupDraft>(EMPTY_DRAFT);
  const [draftBase, setDraftBase] = useState<GroupDraft>(EMPTY_DRAFT);

  const open = creating || editing !== null;
  const isDirty = open && JSON.stringify(draft) !== JSON.stringify(draftBase);
  useUnsavedGuard(Boolean(isDirty));

  const reset = useCallback(() => {
    setCreating(false);
    setEditing(null);
  }, []);

  const openCreate = useCallback(() => {
    setDraft(EMPTY_DRAFT);
    setDraftBase(EMPTY_DRAFT);
    setEditing(null);
    setCreating(true);
  }, []);

  const openEdit = useCallback((group: UserGroupView) => {
    const next = toDraft(group);
    setDraft(next);
    setDraftBase(next);
    setEditing(group);
    setCreating(false);
  }, []);

  const patch = useCallback((next: Partial<GroupDraft>) => {
    setDraft((prev) => ({ ...prev, ...next }));
  }, []);

  /** 渠道勾选切换：在草稿的 channelIds 里增删一个 channelId（抽屉只回传 channelId，自己读当前草稿） */
  const toggleChannel = useCallback((channelId: string) => {
    setDraft((prev) => ({
      ...prev,
      channelIds: prev.channelIds.includes(channelId)
        ? prev.channelIds.filter((id) => id !== channelId)
        : [...prev.channelIds, channelId],
    }));
  }, []);

  const addOverride = useCallback(
    () =>
      patch({
        overrides: [
          ...draft.overrides,
          { modelKey: '', ratioPercent: '100', pointsPerUsd: '1', pointsPerCny: '0.14' },
        ],
      }),
    [draft.overrides, patch],
  );

  const updateOverride = useCallback(
    (index: number, next: Partial<OverrideDraft>) =>
      patch({
        overrides: draft.overrides.map((item, i) => (i === index ? { ...item, ...next } : item)),
      }),
    [draft.overrides, patch],
  );

  const removeOverride = useCallback(
    (index: number) =>
      patch({ overrides: draft.overrides.filter((_, i) => i !== index) }),
    [draft.overrides, patch],
  );

  /** 校验并产出提交载荷；失败时返回错误文案（页面负责 toast） */
  const build = useCallback(() => buildGroupPayload(draft), [draft]);

  return {
    open,
    creating,
    editing,
    draft,
    isDirty,
    reset,
    openCreate,
    openEdit,
    patch,
    toggleChannel,
    addOverride,
    updateOverride,
    removeOverride,
    build,
  };
}
