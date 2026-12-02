import { useMemo } from 'react';
import {
  ActionButton,
  RowMenu,
  StatusTag,
  ToneBadge,
  type AdminColumn,
} from './components';
import { formatDate } from './utils';
import { EFFECTIVE_META, TYPE_LABEL, type TagTone } from './constants';
import { inWindow, payloadSummary } from './utils';
import type { AdminCampaign } from './types';

interface UseCampaignColumnsOptions {
  writable: boolean;
  busy: boolean;
  onEdit: (row: AdminCampaign) => void;
  onToggle: (row: AdminCampaign) => void;
  onDelete: (row: AdminCampaign) => void;
}

/**
 * 活动列表列定义。
 *
 * 状态列展示派生生效态，时间窗一列标出「active 但未在窗内」—— 配置生效了却不会
 * 展示，必须让人看见。`data-status` 与可见标签同口径，避免 e2e 按人工 status
 * 断言却看到派生文案。
 */
export function useCampaignColumns({
  writable,
  busy,
  onEdit,
  onToggle,
  onDelete,
}: UseCampaignColumnsOptions) {
  return useMemo<Array<AdminColumn<AdminCampaign>>>(
    () => [
      { key: 'name', title: '活动名称', width: 160, render: (row) => <span>{row.name}</span> },
      {
        key: 'type',
        title: '类型',
        width: 90,
        render: (row) => <span>{TYPE_LABEL[row.type] ?? row.type}</span>,
      },
      {
        key: 'payload',
        title: '内容',
        width: 150,
        render: (row) => <span className="text-muted-foreground">{payloadSummary(row)}</span>,
      },
      {
        key: 'audience',
        title: '投放人群',
        width: 90,
        render: (row) =>
          row.audience?.onlyNewUsers ? (
            <span>仅新用户</span>
          ) : (
            <span className="text-muted-foreground">全站</span>
          ),
      },
      {
        key: 'window',
        title: '时间窗',
        width: 220,
        render: (row) => {
          const live = inWindow(row);
          return (
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
              <span className="tabular-nums text-muted-foreground">
                {formatDate(row.startAt)} ~ {formatDate(row.endAt)}
              </span>
              {/* active 但不在窗内：配置生效了却不会展示，必须让人看见 */}
              {row.status === 'active' && !live && <ToneBadge tone="warn">未在窗内</ToneBadge>}
            </div>
          );
        },
      },
      {
        key: 'status',
        title: '状态',
        width: 90,
        render: (row) => {
          const meta = EFFECTIVE_META[row.effective] ?? {
            label: row.statusLabel,
            tone: 'muted' as TagTone,
          };
          return <StatusTag status={row.effective} label={meta.label} tone={meta.tone} />;
        },
      },
      {
        key: 'ops',
        title: '操作',
        width: 160,
        fixed: 'right',
        render: (row) =>
          writable ? (
            <div className="flex items-center gap-1">
              <ActionButton variant="ghost" size="sm" onClick={() => onEdit(row)}>
                编辑
              </ActionButton>
              {/* 后端 active → 下线，其余 draft/ended/off → 上线；按当前人工状态给动作名 */}
              <ActionButton variant="ghost" size="sm" disabled={busy} onClick={() => onToggle(row)}>
                {row.status === 'active' ? '下线' : '上线'}
              </ActionButton>
              <RowMenu
                label={`${row.name} 更多操作`}
                items={[
                  {
                    key: 'delete',
                    label: '删除',
                    danger: true,
                    onSelect: () => onDelete(row),
                  },
                ]}
              />
            </div>
          ) : null,
      },
    ],
    [writable, busy, onEdit, onToggle, onDelete],
  );
}
