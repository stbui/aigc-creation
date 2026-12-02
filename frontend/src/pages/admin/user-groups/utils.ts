/**
 * 用户分组的纯函数与外部工具入口 —— 目录内文件的唯一外部工具来源。
 *
 * 倍率 / 汇率在「表单百分比 / 普通积分」与「万分比 / 微积分」之间换算，
 * 只在 `toDraft`（回填）与 `toGroupPayload`（提交）两处发生。
 */

import { parseCredits, toCreditsInput } from '../../../lib/microcredits';
import type { UserGroupView } from './types';
import type { GroupDraft } from './constants';

export { parseCredits, toCreditsInput };

export function toDraft(group: UserGroupView): GroupDraft {
  return {
    code: group.code,
    name: group.name,
    description: group.description,
    badgeLabel: group.badgeLabel,
    badgeStyle: group.badgeStyle || 'none',
    sortOrder: String(group.sortOrder),
    // 万分比 → 百分比：9500 → 95
    ratioPercent: String(Math.round(group.ratioBasisPoints / 100)),
    pointsPerUsd: toCreditsInput(group.pointsPerUsdMicrocredits),
    pointsPerCny: toCreditsInput(group.pointsPerCnyMicrocredits),
    allChannels: group.allChannels,
    channelIds: [...group.channelIds],
    overrides: group.modelOverrides.map((item) => ({
      modelKey: item.modelKey,
      ratioPercent: String(Math.round(item.ratioBasisPoints / 100)),
      pointsPerUsd: toCreditsInput(item.pointsPerUsdMicrocredits),
      pointsPerCny: toCreditsInput(item.pointsPerCnyMicrocredits),
    })),
  };
}

/**
 * 表单 → 提交体。校验已在 `groupFormSchema` 完成，这里只做单位换算
 * （百分比 → 万分比、积分 → 微积分）。
 *
 * `code` 创建后不可改：会员套餐按编码映射分组，改编码等于把存量会员整体换组。
 */
export function toGroupPayload(draft: GroupDraft): Record<string, unknown> {
  const overrides = draft.overrides.map((item) => ({
    modelKey: item.modelKey.trim(),
    ratioBasisPoints: Math.round(Number(item.ratioPercent) * 100),
    pointsPerUsdMicrocredits: parseCredits(item.pointsPerUsd) ?? 0,
    pointsPerCnyMicrocredits: parseCredits(item.pointsPerCny) ?? 0,
  }));

  return {
    code: draft.code.trim().toLowerCase(),
    name: draft.name.trim(),
    description: draft.description.trim(),
    badgeLabel: draft.badgeLabel.trim(),
    badgeStyle: draft.badgeStyle,
    sortOrder: Number(draft.sortOrder) || 0,
    ratioBasisPoints: Math.round(Number(draft.ratioPercent) * 100),
    pointsPerUsdMicrocredits: parseCredits(draft.pointsPerUsd) ?? 0,
    pointsPerCnyMicrocredits: parseCredits(draft.pointsPerCny) ?? 0,
    allChannels: draft.allChannels,
    channelIds: draft.allChannels ? [] : draft.channelIds,
    modelOverrides: overrides,
  };
}
