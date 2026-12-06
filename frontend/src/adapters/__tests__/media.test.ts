import { describe, expect, it } from 'vitest';

import { primaryMedia, toMediaRef, toMediaRefs } from '../media';

/**
 * 媒体 adapter 的三条归一决策。
 *
 * 锁住的都是后端契约上的真实分叉：
 *   1. 地址优先级 `signedUrl || sourceUrl` —— 反过来会在签名开启时拿到 403；
 *   2. `modality` 有就用，没有才按 `format` mime 推导（素材投影没有该字段）；
 *   3. 缺地址返回 null 而不是空串 —— 空串会渲染成破图，且有 `<img src="">` 的
 *      隐式请求语义。
 */

describe('toMediaRef', () => {
  it('优先 signedUrl，其次 sourceUrl', () => {
    expect(
      toMediaRef({ id: 'a1', sourceUrl: '/uploads/a.png', signedUrl: '/uploads/a.png?sig=1' })
        ?.url,
    ).toBe('/uploads/a.png?sig=1');
    expect(toMediaRef({ sourceUrl: '/uploads/a.png' })?.url).toBe('/uploads/a.png');
  });

  it('没有可用地址时返回 null', () => {
    expect(toMediaRef(null)).toBeNull();
    expect(toMediaRef(undefined)).toBeNull();
    expect(toMediaRef({})).toBeNull();
    expect(toMediaRef({ sourceUrl: '', signedUrl: null })).toBeNull();
  });

  it('自带 modality 时直接用，不按 format 反推', () => {
    expect(
      toMediaRef({ sourceUrl: '/uploads/a.mp4', format: 'image/png', modality: 'video' })
        ?.modality,
    ).toBe('video');
  });

  it('缺 modality 时按 format mime 推导', () => {
    expect(toMediaRef({ sourceUrl: '/uploads/a.mp4', format: 'video/mp4' })?.modality).toBe(
      'video',
    );
    expect(toMediaRef({ sourceUrl: '/uploads/a.png', format: 'image/png' })?.modality).toBe(
      'image',
    );
    expect(toMediaRef({ sourceUrl: '/uploads/a.bin' })?.modality).toBeUndefined();
  });

  it('只带上真实存在的字段，不用 undefined / 0 占位', () => {
    const ref = toMediaRef({ id: 'a1', sourceUrl: '/uploads/a.png', width: 0, height: 720 });
    expect(ref).toEqual({ assetId: 'a1', url: '/uploads/a.png', height: 720 });
    expect('width' in (ref ?? {})).toBe(false);
    expect('modality' in (ref ?? {})).toBe(false);
  });

  it('assetId 缺失时不落空串（下载签名刷新依赖它）', () => {
    expect(toMediaRef({ sourceUrl: '/uploads/a.png', id: null })?.assetId).toBeUndefined();
  });
});

describe('toMediaRefs', () => {
  it('有 outputAssets 时整体使用，顺序即展示顺序', () => {
    expect(
      toMediaRefs(
        [{ sourceUrl: '/uploads/1.png' }, { sourceUrl: '/uploads/2.png' }],
        { sourceUrl: '/uploads/fallback.png' },
      ).map((m) => m.url),
    ).toEqual(['/uploads/1.png', '/uploads/2.png']);
  });

  it('outputAssets 为空时回落单条 outputAsset', () => {
    expect(toMediaRefs([], { sourceUrl: '/uploads/a.png' }).map((m) => m.url)).toEqual([
      '/uploads/a.png',
    ]);
    expect(toMediaRefs(null, null)).toEqual([]);
  });

  it('缺地址的产出被过滤，不留空项', () => {
    expect(toMediaRefs([{ sourceUrl: '/uploads/1.png' }, {}], null).map((m) => m.url)).toEqual([
      '/uploads/1.png',
    ]);
  });
});

describe('primaryMedia', () => {
  it('取首项；空列表为 undefined', () => {
    expect(primaryMedia([{ url: '/a.png' }, { url: '/b.png' }])?.url).toBe('/a.png');
    expect(primaryMedia([])).toBeUndefined();
  });
});
