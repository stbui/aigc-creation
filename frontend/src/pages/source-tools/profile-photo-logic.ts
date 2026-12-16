import { PRO_MAX_OUTPUT, PRO_RESOLUTIONS, type ProModelKey, type ProRatio, type ProResolution } from './pro-styles';
import type { SourceImage } from './types';

export interface ProfilePhotoState {
  portrait: SourceImage[];
  styles: string[];
  refs: SourceImage[];
  frames: string[];
  bgs: string[];
  extra: string;
  aspect: ProRatio;
  quantity: number;
  modelKey: ProModelKey;
  resolution: ProResolution;
}

export const PRO_DEFAULT_FRAMES = ['half'];
export const PRO_DEFAULT_BGS = ['studio'];
export const PRO_DEFAULT_ASPECT: ProRatio = '3:4';
export const PRO_DEFAULT_MODEL: ProModelKey = 'm2';
export const PRO_DEFAULT_RESOLUTION: ProResolution = '1K';
export const PRO_DEFAULT_QUANTITY = 1;

export function createProfilePhotoState(): ProfilePhotoState {
  return {
    portrait: [],
    styles: [],
    refs: [],
    frames: [...PRO_DEFAULT_FRAMES],
    bgs: [...PRO_DEFAULT_BGS],
    extra: '',
    aspect: PRO_DEFAULT_ASPECT,
    quantity: PRO_DEFAULT_QUANTITY,
    modelKey: PRO_DEFAULT_MODEL,
    resolution: PRO_DEFAULT_RESOLUTION,
  };
}

/** 基础样式数：风格 × 构图 × 背景，加上参考图 × 构图。 */
export function profileStyleCount(state: Pick<ProfilePhotoState, 'styles' | 'refs' | 'frames' | 'bgs'>): number {
  const frames = Math.max(1, state.frames.length);
  const bgs = Math.max(1, state.bgs.length);
  return state.styles.length * frames * bgs + state.refs.length * frames;
}

export function profileTotalImages(state: Pick<ProfilePhotoState, 'styles' | 'refs' | 'frames' | 'bgs' | 'quantity'>): number {
  return Math.max(1, profileStyleCount(state)) * Math.max(1, state.quantity);
}

export function profilePointsPerImage(modelKey: ProModelKey, resolution: ProResolution): number {
  const list = PRO_RESOLUTIONS[modelKey] ?? PRO_RESOLUTIONS[PRO_DEFAULT_MODEL];
  return list.find((item) => item.id === resolution)?.points ?? list[0]?.points ?? 0;
}

export function profileTotalPoints(state: Pick<ProfilePhotoState, 'styles' | 'refs' | 'frames' | 'bgs' | 'quantity' | 'modelKey' | 'resolution'>): number {
  return profileTotalImages(state) * profilePointsPerImage(state.modelKey, state.resolution);
}

export function profileMissingSteps(state: ProfilePhotoState): string[] {
  const missing: string[] = [];
  if (state.portrait.length === 0) missing.push('请先上传人像照');
  const styles = profileStyleCount(state);
  if (styles === 0) missing.push('请选择主题或上传参考图');
  if (state.frames.length === 0) missing.push('请选择构图');
  const total = Math.max(1, styles) * Math.max(1, state.quantity);
  if (total > PRO_MAX_OUTPUT) {
    missing.push(`单次最多生成 ${PRO_MAX_OUTPUT} 张，请减少形象风格、构图 / 背景选项或每种样式生成张数`);
  }
  return missing;
}

export function toggleProfileValue(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}
