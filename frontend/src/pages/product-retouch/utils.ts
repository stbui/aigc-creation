import { MODE_LABEL, MODE_TO_TEMPLATE } from './constants';

/**
 * 产品精修页面的纯函数 —— 目录内文件的唯一本页工具来源。
 *
 * 本页的外部依赖 (接口 / 组件 / hook) 分别走 `api.ts` / `components.ts` /
 * `hooks.ts`; 这里只放不依赖 React 的提交参数拼装与展示口径。
 */

/** 提交给 `useToolTask` 的高级设置 */
export interface RetouchSettings {
  ratio: string;
  resolution: string;
}

/**
 * 模式 → 结果标签中文名。
 *
 * 页面结果卡的角标与提交参数都用 `mode` 作唯一真值；这条只做展示翻译。
 * 未登记的模式返回 `undefined`，调用方决定回落文案 —— 不把英文 key 直接
 * 显示给用户。
 */
export function modeLabelOf(mode: string): string | undefined {
  return MODE_LABEL[mode];
}

/**
 * 把「模式 + 补充要求 + 高级设置」拼成任务参数。
 *
 * - `note` 与 `additionalRequirement` 是同一段用户输入的两个字段名,
 *   后端两条读法都认, 保持同时下发;
 * - `imageRatio` 只在用户显式改过比例时出现, 原比例不带该字段,
 *   避免服务端把「原比例」当成一次重设;
 * - 模板码由 `mode` 唯一确定, 页面不再自行拼字符串。
 */
export function retouchPayload(
  mode: string,
  note: string,
  settings: RetouchSettings,
): Record<string, unknown> {
  const trimmedNote = note.trim();
  return {
    mode,
    note: trimmedNote,
    templateCode: MODE_TO_TEMPLATE[mode],
    additionalRequirement: trimmedNote,
    ...(settings.ratio !== 'original' ? { imageRatio: settings.ratio } : {}),
    ratio: settings.ratio,
    size: settings.resolution,
  };
}
