import { PRO_RESOLUTIONS, type ProModelKey, type ProRatio, type ProResolution } from './pro-styles';
import {
  AI_EDIT_BRIEF_MAX_LENGTH,
  AI_EDIT_DEFAULT_ASPECT,
  AI_EDIT_DEFAULT_MODEL,
  AI_EDIT_DEFAULT_QUANTITY,
  AI_EDIT_DEFAULT_RESOLUTION,
  AI_EDIT_MAX_IMAGES,
} from './ai-edit-config';
import type { SourceImage } from './types';

export interface AiEditState {
  images: SourceImage[];
  brief: string;
  aspect: ProRatio;
  quantity: number;
  modelKey: ProModelKey;
  resolution: ProResolution;
}

export function createAiEditState(): AiEditState {
  return {
    images: [],
    brief: '',
    aspect: AI_EDIT_DEFAULT_ASPECT,
    quantity: AI_EDIT_DEFAULT_QUANTITY,
    modelKey: AI_EDIT_DEFAULT_MODEL,
    resolution: AI_EDIT_DEFAULT_RESOLUTION,
  };
}

export function aiEditPointsPerImage(modelKey: ProModelKey, resolution: ProResolution): number {
  const list = PRO_RESOLUTIONS[modelKey] ?? PRO_RESOLUTIONS[AI_EDIT_DEFAULT_MODEL];
  return list.find((item) => item.id === resolution)?.points ?? list[0]?.points ?? 0;
}

export function aiEditTotalImages(state: AiEditState): number {
  return Math.max(1, state.quantity);
}

export function aiEditTotalPoints(state: AiEditState): number {
  return aiEditTotalImages(state) * aiEditPointsPerImage(state.modelKey, state.resolution);
}

/** 校验：分步引导与提交禁用完全由缺步决定。 */
export function aiEditMissingSteps(state: AiEditState): string[] {
  const missing: string[] = [];
  if (state.images.length === 0) missing.push('请先上传图片');
  if (state.brief.length > AI_EDIT_BRIEF_MAX_LENGTH) {
    missing.push(`改图指令最多 ${AI_EDIT_BRIEF_MAX_LENGTH} 字`);
  }
  if (state.images.length > AI_EDIT_MAX_IMAGES) {
    missing.push(`最多上传 ${AI_EDIT_MAX_IMAGES} 张图片`);
  }
  return missing;
}
