import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SearchX } from 'lucide-react';

import {
  ActionButton,
  AdminPage,
  EmptyState,
  ListError,
  PageSkeleton,
  RefreshButton,
  SaveBar,
  SkeletonPanel,
  StaleError,
  ToneBadge,
} from './components';
import { SETTINGS_SECTIONS } from './constants';
import { useAdmin } from './hooks';
import { SettingsSaveDialog } from './SettingsSaveDialog';
import { SettingsSection } from './SettingsSection';
import { SettingsSidebar } from './SettingsSidebar';
import type { SettingSectionKey } from './types';
import { useSettingsDraft } from './useSettingsDraft';
import { sectionStatsFor, settingGroupsFor, totalStats } from './utils';

/**
 * 系统设置：左侧分类导航 + 右侧分区卡片的工作台布局。
 *
 * - 顶部检索跨分区过滤配置项，避免在长页里逐段找；
 * - 左栏显示每个分区的待保存 / 已自定义数量，点击滚动定位；
 * - 右栏按分区渲染卡片，草稿跨分区共用，底部统一保存；
 * - `?section=` 记录当前定位分区，刷新后仍停在原处。
 *
 * 取数、草稿与保存仍在 `useSettingsDraft`；生效时机只在保存确认里逐项给出。
 */
export function AdminSettingsPage() {
  const { can } = useAdmin();
  const editable = can('setting.write');
  const model = useSettingsDraft();
  const { settings, groups, loading, error, reload, changedKeys } = model;
  const [query, setQuery] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const sectionRefs = useRef(new Map<SettingSectionKey, HTMLElement>());

  const sectionStats = useMemo(
    () => sectionStatsFor(groups, changedKeys),
    [changedKeys, groups],
  );
  const totals = useMemo(() => totalStats(sectionStats), [sectionStats]);
  const views = useMemo(() => settingGroupsFor(groups, query), [groups, query]);

  const rawSection = searchParams.get('section');
  const activeKey = SETTINGS_SECTIONS.some((section) => section.key === rawSection)
    ? (rawSection as SettingSectionKey)
    : (views[0]?.section.key ?? 'brand');

  // 深链或刷新后停在 `?section=` 指定的分区，而不是回到页首。
  useEffect(() => {
    if (!settings || !rawSection || query.trim()) return;
    sectionRefs.current
      .get(rawSection as SettingSectionKey)
      ?.scrollIntoView({ block: 'start' });
  }, [query, rawSection, settings]);

  const navigate = (key: SettingSectionKey) => {
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current);
        if (key === 'brand') params.delete('section');
        else params.set('section', key);
        return params;
      },
      { replace: true },
    );
    sectionRefs.current.get(key)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const searchActive = query.trim().length > 0;
  const description = editable
    ? '按分类管理品牌、系统运行、上传、模型、积分退回与备份策略。修改先进入草稿，一次保存生效。'
    : '当前账号无 setting.write 权限，仅可查看。';

  if (loading && !settings) {
    return (
      <PageSkeleton
        title="系统设置"
        description={description}
        body={
          <div className="grid gap-4 lg:grid-cols-[248px_minmax(0,1fr)]">
            <SkeletonPanel rows={6} className="mb-0" />
            <div className="flex flex-col gap-4">
              <SkeletonPanel rows={5} className="mb-0" />
              <SkeletonPanel rows={7} className="mb-0" />
            </div>
          </div>
        }
      />
    );
  }
  if (error && !settings) return <ListError error={error} onRetry={() => void reload()} />;
  if (!settings) return <EmptyState title="暂无配置项" />;

  return (
    <AdminPage
      title="系统设置"
      description={description}
      actions={
        <>
          <RefreshButton loading={loading} onRefresh={() => void reload()} />
          {editable ? (
            model.dirtyCount > 0 ? (
              <ToneBadge tone="warn">{model.dirtyCount} 项待保存</ToneBadge>
            ) : (
              <ToneBadge tone="success">已保存</ToneBadge>
            )
          ) : (
            <ToneBadge tone="neutral">只读</ToneBadge>
          )}
        </>
      }
    >
      {error && <StaleError error={error} onRetry={() => void reload()} />}

      <div className="grid items-start gap-4 lg:grid-cols-[248px_minmax(0,1fr)]">
        <SettingsSidebar
          sections={SETTINGS_SECTIONS}
          stats={sectionStats}
          query={query}
          onQueryChange={setQuery}
          activeKey={activeKey}
          onNavigate={(section) => navigate(section.key)}
          editable={editable}
          totalDirty={totals.dirty}
          totalOverridden={totals.overridden}
        />

        <div className="flex min-w-0 flex-col gap-4">
          {searchActive && (
            <p className="text-[12.5px] text-muted-foreground" role="status">
              检索「{query.trim()}」命中 {views.reduce((sum, view) => sum + view.items.length, 0)}{' '}
              项，分布在 {views.length} 个分区。
            </p>
          )}

          {views.length === 0 ? (
            <EmptyState
              title="没有匹配的设置项"
              description="换个关键词，或清空搜索查看全部配置。设置项支持按中文标题、说明与英文键名检索。"
              action={
                <ActionButton variant="secondary" onClick={() => setQuery('')}>
                  清空搜索
                </ActionButton>
              }
            />
          ) : (
            views.map(({ section, items }) => (
              <SettingsSection
                key={section.key}
                section={section}
                items={items}
                stats={sectionStats[section.key]}
                model={model}
                editable={editable}
                sectionRef={(element) => {
                  if (element) sectionRefs.current.set(section.key, element);
                  else sectionRefs.current.delete(section.key);
                }}
              />
            ))
          )}

          {searchActive && views.length > 0 && (
            <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <SearchX className="size-3.5" aria-hidden />
              检索状态下只会看到命中的配置项；清空搜索可恢复完整分区。
            </p>
          )}
        </div>
      </div>

      {editable && model.dirtyCount > 0 && (
        <SaveBar className="mt-4">
          <span className="min-w-0 flex-1 text-xs text-muted-foreground">
            共 {model.dirtyCount} 项变更待保存
            {model.clears.size > 0 ? `，其中 ${model.clears.size} 项恢复默认` : ''}
          </span>
          <div className="flex shrink-0 items-center gap-2">
            <ActionButton variant="secondary" disabled={model.busy} onClick={model.discardChanges}>
              放弃变更
            </ActionButton>
            <ActionButton disabled={model.busy} onClick={model.openConfirm}>
              保存变更
            </ActionButton>
          </div>
        </SaveBar>
      )}

      <SettingsSaveDialog model={model} />
    </AdminPage>
  );
}
