import type { LucideIcon } from 'lucide-react';
import type { CapabilityDef, CapabilityGroup } from '../../types/api';
import { capabilityById, isCapabilityVisible, toolPath } from '../../lib/capabilities';
import { runtimeOf } from '../../lib/constants';
import { WORKBENCH_ART } from './constants';

/**
 * 工作台页面的纯函数与外部工具出口 —— 目录内文件的唯一本页工具来源。
 *
 * 本页的外部依赖 (接口 / 组件 / hook) 分别走 `api.ts` / `components.ts` /
 * `hooks.ts`; 这里放工具目录聚合、能力注册表查询、运行时结论与状态文案。
 */

/** 能力注册表查询 / 可见性 / 工具路径 */
export { capabilityById, isCapabilityVisible, toolPath } from '../../lib/capabilities';
/** 运行时结论（运营下线 / 无可用线路） */
export { runtimeOf } from '../../lib/constants';
/** 最近任务列表的时刻：月-日 时:分 */
export { formatCompactDateTime } from '../../lib/format';

/** 工作台工具条目的统一形态: 后端能力与前端 source-tools 都归一到这一种。 */
export interface ToolEntry {
  /** 稳定 key: 能力用 `cap:<id>`, 源工具用 `src:<slug>` */
  key: string;
  name: string;
  summary: string;
  to: string;
  /** 能力示例图; 源工具没有示例图 */
  image?: string;
  /** 能力图标本地路径; 源工具用 Lucide 图标 */
  iconSrc?: string;
  icon?: LucideIcon;
  /** 无示例图时的兜底图标（能力） */
  capabilityId?: string;
  badges: string[];
  disabled: boolean;
  title?: string;
}

/** 工具分组: 能力按后端 groups，源工具按前端 SOURCE_TOOL_GROUPS。 */
export interface ToolSection {
  id: string;
  label: string;
  desc?: string;
  entries: ToolEntry[];
}

/** 聚合分组所需的最小源工具结构（由 constants 的 SOURCE_TOOL_GROUPS 满足）。 */
export interface SourceToolGroupInput {
  id: string;
  label: string;
  items: Array<{ slug: string; name: string; summary: string; icon: LucideIcon }>;
}

/**
 * 聚合工作台「所有工具」目录。
 *
 * 能力来自后端清单的全部可见项（不再受 workbenchIds 精选限制），
 * 源工具来自前端配置；两者归一为 ToolEntry 并按各自分组排列。
 */
export function buildToolSections(
  items: CapabilityDef[],
  groups: CapabilityGroup[],
  sourceSections: SourceToolGroupInput[],
): ToolSection[] {
  const capabilitySections: ToolSection[] = groups.map((group) => ({
    id: group.id,
    label: group.name,
    desc: group.desc,
    entries: items
      .filter((item) => item.group === group.id && isCapabilityVisible(item))
      .map((item) => {
        const art = WORKBENCH_ART[item.id];
        const rt = runtimeOf(item);
        const badges: string[] = [];
        if (item.badge) badges.push(item.badge);
        if (item.mode === 'planned') badges.push('规划中');
        if (item.mode !== 'planned' && rt.effective === 'disabled') badges.push('已下线');
        if (item.mode !== 'planned' && rt.effective === 'unavailable') badges.push('暂不可用');
        return {
          key: `cap:${item.id}`,
          name: item.name,
          summary: item.summary,
          to: toolPath(item.id),
          image: art?.image,
          iconSrc: art?.icon,
          capabilityId: item.id,
          badges,
          disabled: item.mode === 'planned' || rt.effective === 'disabled',
          title:
            rt.effective === 'disabled'
              ? rt.reason || '该创作工具已下线'
              : rt.effective === 'unavailable'
                ? rt.reason || '该创作工具暂时不可用'
                : undefined,
        };
      }),
  }));

  const sourceToolSections: ToolSection[] = sourceSections.map((group) => ({
    id: `source:${group.id}`,
    label: group.label,
    entries: group.items.map((tool) => ({
      key: `src:${tool.slug}`,
      name: tool.name,
      summary: tool.summary,
      to: `/source-tools/${tool.slug}`,
      icon: tool.icon,
      badges: [],
      disabled: false,
    })),
  }));

  return [...capabilitySections, ...sourceToolSections];
}

/** 任务状态 → 用户可读文案 */
export function statusLabel(s: string): string {
  return s === 'succeeded' ? '已完成' : s === 'failed' ? '失败' : '进行中';
}

/**
 * 能力所属分组名（流水表的「业务类型」列）。
 *
 * 直接读后端下发的 groups，不在前端把 group id 硬映射成中文名 ——
 * 后端新增第 4 组时前端零改动。
 */
export function groupNameOf(capability: string, groups: CapabilityGroup[]): string {
  const g = capabilityById(capability)?.group;
  return groups.find((x) => x.id === g)?.name ?? '';
}
