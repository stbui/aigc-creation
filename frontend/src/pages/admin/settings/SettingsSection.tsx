import { EmptyState, Panel, ToneBadge } from './components';
import { SettingItemRow } from './SettingItemRow';
import type { AdminSettingGroup, SettingItem, SettingSectionMeta } from './types';
import type { SettingsDraft } from './useSettingsDraft';

/**
 * 一个配置分区：整行平铺的配置项清单。
 *
 * 页面不再有右侧栏，生效时机只在保存确认里逐项给出（`utils.effectForSetting`），
 * 不在这里重复一遍。角标的「N 项待保存」按本分区 key 前缀统计，
 * 真正的保存仍是全页统一提交（跨分区改动一次确认）。
 */
export function SettingsSection({
  section,
  group,
  model,
  editable,
}: {
  section: SettingSectionMeta;
  group: AdminSettingGroup | undefined;
  model: SettingsDraft;
  editable: boolean;
}) {
  const items = group?.items ?? [];
  const dirty = model.changedKeys.filter((key) => key.startsWith(`${section.key}.`)).length;
  const readOnly = items.length > 0 && items.every((item) => item.readOnly);

  return (
    <Panel
      narrow
      title={section.title}
      note={section.note}
      extra={<ToneBadge tone={dirty > 0 ? 'warn' : readOnly ? 'neutral' : 'success'}>
        {dirty > 0 ? `${dirty} 项待保存` : readOnly ? '只读' : '已保存'}
      </ToneBadge>}
    >
      {items.length === 0 ? (
        <EmptyState title="该分区暂无配置项" />
      ) : (
        <div className="flex flex-col">
          {items.map((item: SettingItem) => (
            <SettingItemRow
              key={item.key}
              item={item}
              value={item.key in model.draft ? model.draft[item.key] : item.value}
              draft={item.key in model.draft}
              clearing={model.clears.has(item.key)}
              editable={editable}
              onChange={(value) => model.setValue(item.key, value)}
              onRevert={() => model.revert(item.key)}
              onClear={() => model.requestClear(item.key)}
            />
          ))}
        </div>
      )}
    </Panel>
  );
}
