import {
  ID_PHOTO_BACKGROUNDS,
  ID_PHOTO_POINTS_PER_IMAGE,
  ID_PHOTO_SIZES,
  type IdPhotoBackground,
  type IdPhotoSize,
} from './id-photo-config';
import type { SourceImage } from './types';

export interface IdPhotoState {
  portrait: SourceImage[];
  size: IdPhotoSize;
  bg: IdPhotoBackground;
  extra: string;
  quantity: number;
}

export const ID_PHOTO_DEFAULT_SIZE: IdPhotoSize = ID_PHOTO_SIZES[0].value;
export const ID_PHOTO_DEFAULT_BG: IdPhotoBackground = ID_PHOTO_BACKGROUNDS[0].value;
export const ID_PHOTO_DEFAULT_QUANTITY = 1;

export function createIdPhotoState(): IdPhotoState {
  return {
    portrait: [],
    size: ID_PHOTO_DEFAULT_SIZE,
    bg: ID_PHOTO_DEFAULT_BG,
    extra: '',
    quantity: ID_PHOTO_DEFAULT_QUANTITY,
  };
}

export function idPhotoSizeOf(value: IdPhotoSize) {
  return ID_PHOTO_SIZES.find((item) => item.value === value) ?? ID_PHOTO_SIZES[0];
}

export function idPhotoTotalPoints(state: Pick<IdPhotoState, 'quantity'>): number {
  return Math.max(1, state.quantity) * ID_PHOTO_POINTS_PER_IMAGE;
}

export function idPhotoMissingSteps(state: IdPhotoState): string[] {
  return state.portrait.length === 0 ? ['请先上传人像照'] : [];
}
