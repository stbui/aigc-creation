import { ArrowUpRight, CircleDot } from 'lucide-react';
import { Link } from 'react-router-dom';

import { EmptyState, ToneBadge } from './components';
import { SettingItemRow } from './SettingItemRow';
import type { SectionStats, SettingItem, SettingsSectionMeta } from './types';
import type { SettingsDraft } from './useSettingsDraft';

/**
 * 一个配置分区卡片。
 *
 * 卡片头部给出分区结论、自定义项数量与待保存数量；正文是配置行清单。
 * 分区不再占用页签，多个分区在右栏纵向排列，检索时只渲染命中的分区。
 */
export function SettingsSection({
  section,
  items,
  stats,
  model,
  editable,
  sectionRef,
}: {
  section: SettingsSectionMeta;
  items: SettingItem[];
  stats: SectionStats;
  model: SettingsDraft;
  editable: boolean;
  sectionRef?: (element: HTMLElement | null) => void;
}) {
  const Icon = section.icon;
  const readOnly = items.length > 0 && items.every((item) => item.readOnly);

  return (
    <section
      ref={sectionRef}
      data-testid="admin-panel"
      id={`settings-section-${section.key}`}
      aria-labelledby={`settings-section-${section.key}-title`}
      className="panel scroll-mt-4 overflow-hidden"
    >
      <div className="flex flex-wrap items-start gap-3 border-b border-border-row px-5 py-4">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-surface-muted text-ink-soft">
          <Icon className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id={`settings-section-${section.key}-title`}
              className="text-[14px] font-semibold text-foreground"
            >
              {section.title}
            </h2>
            <span className="text-[12px] text-muted-foreground tabular-nums">
              {items.length} 项
            </span>
            {stats.dirty > 0 && <ToneBadge tone="warn">{stats.dirty} 项待保存</ToneBadge>}
            {stats.dirty === 0 && readOnly && <ToneBadge tone="neutral">只读</ToneBadge>}
            {stats.overridden > 0 && (
              <ToneBadge tone="neutral">
                <CircleDot className="mr-1 inline size-3" aria-hidden />
                {stats.overridden} 项已自定义
              </ToneBadge>
            )}
          </div>
          <p className="mt-1 text-[12.5px] leading-5 text-muted-foreground">{section.note}</p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="p-5">
          <EmptyState title="该分区暂无匹配配置项" />
        </div>
      ) : (
        <div className="divide-y divide-border-row">
          {items.map((item) => (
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

      {section.key === 'system' && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border-row bg-surface-soft px-5 py-3 text-[12px] text-muted-foreground">
          <span>邮件、第三方登录、支付与退款等专项配置已拆到独立工作台。</span>
          <Link
            to="/admin/email"
            className="inline-flex items-center gap-0.5 font-medium text-foreground hover:underline"
          >
            前往邮箱配置
            <ArrowUpRight className="size-3" aria-hidden />
          </Link>
        </div>
      )}
    </section>
  );
}
