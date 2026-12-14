import { describe, expect, it } from 'vitest';
import { type AssetStorageRef, isCloudAsset } from './asset-display-url';

/**
 * 云端素材判据：只有「非本地后端 + 有 storageKey」才需要按 key 重签。
 *
 * 判宽了会把本地 /uploads/* 也送进云端签名链路；判窄了会继续下发
 * 写入时的预签名地址，过期后整页 403。
 */
const ref = (over: Partial<AssetStorageRef>): AssetStorageRef => ({
  sourceUrl: '/uploads/a.png',
  ...over,
});

describe('isCloudAsset', () => {
  it('云端后端且带 key 才为真', () => {
    expect(isCloudAsset(ref({ storageBackend: 's3', storageKey: 'huojue/a.png' }))).toBe(true);
  });

  it('本地后端、缺 key 或历史空记录的都不适用', () => {
    expect(isCloudAsset(ref({ storageBackend: 'local', storageKey: 'original/a.png' }))).toBe(
      false,
    );
    expect(isCloudAsset(ref({ storageBackend: 's3', storageKey: null }))).toBe(false);
    expect(isCloudAsset(ref({ storageBackend: null, storageKey: 'huojue/a.png' }))).toBe(false);
    expect(isCloudAsset(ref({}))).toBe(false);
  });
});
