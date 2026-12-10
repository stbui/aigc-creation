import { Search, X } from 'lucide-react';

import { IconButton } from './components';
import type { SectionStatsMap, SectionStats, SettingsSectionMeta } from './types';

/**
 * 左栏分类导航：分区 + 检索 + 保存状态概览。
 *
 * 导航只负责定位与筛选，不承载保存动作；点击分区滚动到右栏对应卡片，
 * 检索时列出命中数量为零的分区，帮助运营判断是「没有这一项」而不是「滚丢了」。
 */
export function SettingsSidebar({
  sections,
  stats,
  query,
  onQueryChange,
  activeKey,
  onNavigate,
  editable,
  totalDirty,
  totalOverridden,
}: {
  sections: readonly SettingsSectionMeta[];
  stats: SectionStatsMap;
  query: string;
  onQueryChange: (value: string) => void;
  activeKey: string;
  onNavigate: (section: SettingsSectionMeta) => void;
  editable: boolean;
  totalDirty: number;
  totalOverridden: number;
}) {
  return (
    <aside className="flex flex-col gap-3 lg:sticky lg:top-4 lg:self-start">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          type="search"
          aria-label="搜索设置项"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="搜索设置项、键名或关键词"
          className="h-9 w-full rounded-[8px] border border-border bg-card pl-9 pr-9 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/30"
        />
        {query && (
          <IconButton
            icon={X}
            label="清空搜索"
            size="xs"
            onClick={() => onQueryChange('')}
            className="absolute right-1 top-1/2 -translate-y-1/2"
          />
        )}
      </div>

      <nav aria-label="设置分类" className="panel overflow-hidden">
        <ul className="flex flex-col">
          {sections.map((section) => {
            const sectionStats = stats[section.key];
            const active = activeKey === section.key;
            const Icon = section.icon;
            return (
              <li key={section.key} className="border-b border-border-row last:border-b-0">
                <button
                  type="button"
                  aria-current={active ? 'true' : undefined}
                  onClick={() => onNavigate(section)}
                  className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-[13px] text-ink-soft transition-colors hover:bg-surface-hover data-[active=true]:bg-surface-muted data-[active=true]:font-medium data-[active=true]:text-foreground"
                  data-active={active}
                >
                  <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{section.label}</span>
                  <SectionBadge stats={sectionStats} />
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="rounded-[8px] border border-border bg-card px-3.5 py-3 text-[12px] leading-5 text-muted-foreground">
        <p className="font-medium text-foreground">保存方式</p>
        <p className="mt-1">
          {editable
            ? '修改先进入草稿，跨分区一次保存。未保存离开页面会提示。'
            : '当前账号只有查看权限，所有控件均已锁定。'}
        </p>
        <dl className="mt-2 grid grid-cols-2 gap-2 border-t border-border-row pt-2">
          <div>
            <dt className="text-muted-foreground">待保存</dt>
            <dd className="text-[13px] font-medium text-foreground tabular-nums">{totalDirty}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">已自定义</dt>
            <dd className="text-[13px] font-medium text-foreground tabular-nums">
              {totalOverridden}
            </dd>
          </div>
        </dl>
      </div>
    </aside>
  );
}

function SectionBadge({ stats }: { stats: SectionStats }) {
  if (stats.dirty > 0) {
    return (
      <span className="rounded-full bg-warn-soft px-1.5 text-[12px] font-medium leading-5 text-warn-text tabular-nums">
        {stats.dirty}
      </span>
    );
  }
  if (stats.overridden > 0) {
    return (
      <span className="rounded-full bg-surface-muted px-1.5 text-[12px] leading-5 text-muted-foreground tabular-nums">
        {stats.overridden}
      </span>
    );
  }
  return <span className="text-[12px] text-muted-foreground tabular-nums">{stats.total}</span>;
}
