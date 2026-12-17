/**
 * 视频创作工作台纯函数 —— 静态交互层工具函数。
 */

import {
  ALL_TEMPLATES,
  CAMERA_GROUP_LABELS,
  CAMERA_OPTIONS,
  REFERENCE_MODES,
  type CameraOptionKey,
  type CameraState,
  type PromptTemplate,
  type ReferenceMode,
  type TemplateCategory,
  type VideoTemplate,
  type WorkbenchParams,
} from './constants';

/** 底部参数胶囊文案：`720p · 5s · 16:9 · 1`。 */
export function paramsSummary(params: WorkbenchParams): string {
  return `${params.resolution} · ${params.duration}s · ${params.ratio} · ${params.count}`;
}

/** 当前参考模式对象；未命中回退第一项。 */
export function currentMode(id: string): ReferenceMode {
  return REFERENCE_MODES.find((item) => item.id === id) ?? REFERENCE_MODES[0];
}

/** 当前档位下可用的参考模式（极致档位追加 视频编辑 / 视频延长）。 */
export function visibleModes(extraModeIds: readonly string[]): ReferenceMode[] {
  return REFERENCE_MODES.filter((item) => !item.extremeOnly || extraModeIds.includes(item.id));
}

/** 按分类筛选预制视频模板：全部模板返回全部。 */
export function filterTemplates<T extends { categories: string[] }>(
  templates: readonly T[],
  category: TemplateCategory | string,
): T[] {
  if (category === ALL_TEMPLATES) return [...templates];
  return templates.filter((template) => template.categories.includes(category));
}

/** 把模板提示词灌入工作台（覆盖）。 */
export function promptFromTemplate(template: VideoTemplate): string {
  return template.prompt.trim();
}

/** 时长字符串（如 `15s`）→ 秒数。 */
export function durationSecondsOf(duration: string): number {
  const match = /^(\d+)s$/i.exec(duration.trim());
  return match ? Number(match[1]) : 5;
}

/** 过滤提示词模板：分类 / 关键词 / 我的模板。 */
export function filterPromptTemplates(
  templates: readonly PromptTemplate[],
  options: { category: string; query: string; myOnly?: boolean },
): PromptTemplate[] {
  const keyword = options.query.trim().toLowerCase();
  return templates.filter((template) => {
    if (options.myOnly && template.category !== '我的模板') return false;
    if (!options.myOnly && options.category && template.category !== options.category) return false;
    if (!keyword) return true;
    return (
      template.title.toLowerCase().includes(keyword) ||
      template.desc.toLowerCase().includes(keyword) ||
      template.category.toLowerCase().includes(keyword)
    );
  });
}

/** 提示词模板「填入」对应的完整提示词（参考页为替换输入框内容，而非追加）。 */
export function templatePrompt(template: PromptTemplate): string {
  return (template.prompt || template.desc || template.title).trim();
}

/** 运镜控制摘要（保存时追加到提示词）。 */
export function cameraSummary(camera: CameraState): string {
  const parts: string[] = [];
  (Object.keys(CAMERA_OPTIONS) as CameraOptionKey[]).forEach((key) => {
    const value = camera[key];
    if (value && value !== '自动') parts.push(`${CAMERA_GROUP_LABELS[key]}：${value}`);
  });
  if (camera.azimuth !== 0) parts.push(`方位角：${camera.azimuth}°`);
  if (camera.pitch !== 0) parts.push(`俯仰角：${camera.pitch}°`);
  if (camera.bodyRotate !== 0) parts.push(`机身旋转：${camera.bodyRotate}°`);
  return parts.length ? `【摄影机控制】${parts.join('，')}` : '';
}

/** 追加运镜控制摘要到提示词。 */
export function appendCamera(prompt: string, camera: CameraState): string {
  const summary = cameraSummary(camera);
  if (!summary) return prompt;
  const base = prompt.trim();
  return base ? `${base}\n${summary}` : summary;
}

/** 角度文案：自动 → 自动，否则 `${value}°`。 */
export function degreeLabel(value: number): string {
  return `${Math.round(value)}°`;
}

/** 分镜总时长。 */
export function shotsTotal(shots: readonly { seconds: number }[]): number {
  return shots.reduce((total, shot) => total + shot.seconds, 0);
}

/** 夹取到区间。 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}
