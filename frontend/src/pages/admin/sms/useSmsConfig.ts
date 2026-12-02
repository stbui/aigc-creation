import { useMemo, useState } from 'react';
import { adminSettingsApi } from './api';
import { SMS_SETTING_KEYS } from './constants';
import { useAdminResource, useToast, useUnsavedGuard } from './hooks';
import type { AdminSettingValue, SmsSettingItem } from './types';
import { smsSettingItems } from './utils';

export function useSmsConfig() {
  const toast = useToast();
  const {
    data: settings,
    loading,
    error,
    reload,
  } = useAdminResource(() => adminSettingsApi.read());
  const items = useMemo(() => smsSettingItems(settings), [settings]);
  const itemMap = useMemo(() => new Map(items.map((item) => [item.key, item])), [items]);
  const [draft, setDraft] = useState<Record<string, AdminSettingValue>>({});
  const [clears, setClears] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const dirtyCount = Object.keys(draft).length + clears.size;
  useUnsavedGuard(dirtyCount > 0);

  const itemFor = (key: string) => itemMap.get(key);
  const valueFor = (key: string) =>
    Object.prototype.hasOwnProperty.call(draft, key) ? draft[key] : (itemFor(key)?.value ?? null);
  const configuredFor = (key: string) => {
    const item = itemFor(key);
    return Boolean(
      item?.hasSecret ||
        item?.overridden ||
        (Object.prototype.hasOwnProperty.call(draft, key) && String(draft[key] ?? '').trim()),
    );
  };
  const setValue = (key: string, value: AdminSettingValue) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setClears((current) => {
      const next = new Set(current);
      next.delete(key);
      return next;
    });
  };
  const requestClear = (key: string) => {
    setDraft((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    setClears((current) => new Set(current).add(key));
  };
  const undoClear = (key: string) =>
    setClears((current) => {
      const next = new Set(current);
      next.delete(key);
      return next;
    });
  const discard = () => {
    setDraft({});
    setClears(new Set());
  };
  const save = async () => {
    setSaving(true);
    try {
      const changes = Object.fromEntries(
        Object.entries(draft).filter(([key]) => SMS_SETTING_KEYS.has(key) && !clears.has(key)),
      );
      const clearKeys = [...clears].filter((key) => SMS_SETTING_KEYS.has(key));
      const result = await adminSettingsApi.update({ settings: changes, clears: clearKeys });
      discard();
      await reload();
      toast.success(
        '短信配置已保存',
        `${result.updated.length + result.cleared.length} 项变更将在后续短信中生效。`,
      );
    } catch (cause) {
      toast.error(
        '短信配置保存失败',
        cause instanceof Error ? cause.message : '请检查配置后重试。',
      );
    } finally {
      setSaving(false);
    }
  };
  return {
    settings,
    loading,
    error,
    reload,
    items,
    itemFor,
    valueFor,
    configuredFor,
    setValue,
    requestClear,
    undoClear,
    clearPending: (key: string) => clears.has(key),
    dirtyCount,
    saving,
    save,
    discard,
  };
}

export type SmsConfigState = ReturnType<typeof useSmsConfig>;
