import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  ensureProject: vi.fn(),
  start: vi.fn(),
  resolveModelKey: vi.fn(),
  pollToResult: vi.fn(),
  downloadUrlsAsZip: vi.fn(),
  downloadAsset: vi.fn(),
  message: {
    error: vi.fn(),
    warning: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock('../../../ui', () => ({
  useApp: () => ({ message: mocks.message }),
}));

vi.mock('../../../hooks/useProject', () => ({
  useProject: () => ({ ensureProject: mocks.ensureProject }),
}));

vi.mock('../../../hooks/useGenerateError', () => ({
  useGenerateError: () => vi.fn(),
}));

vi.mock('../api', () => ({
  generateApi: { start: mocks.start },
  newIdempotencyKey: () => 'idem-1',
  resolveModelKey: mocks.resolveModelKey,
}));

/* 轮询收口在 ../utils 一层，直接换掉它，避免依赖真实 api 重试节奏 */
vi.mock('../utils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../utils')>();
  return {
    ...actual,
    pollToResult: mocks.pollToResult,
    downloadUrlsAsZip: mocks.downloadUrlsAsZip,
    downloadDirect: mocks.downloadAsset,
  };
});

import { useSkuBatch, useSkuDownload } from '../hooks';

/**
 * SKU 当前批次「一键下载」的换签链路（Item 90 / G13）。
 *
 * 产出地址是带时效的签名 URL，`downloadUrlsAsZip` 只有拿到 `assetId` 才能在
 * 410 / 40104 时换新签名。轮询回填曾经只写 `status/url/尺寸/错误码`，导致刚
 * 生成完的一批 `batchItems` 恒缺 id，ZIP 换签永远不生效 —— 这里锁住
 * 「新批次生成完成 → handleDownloadAll → 每个条目都带非空 assetId」。
 */
describe('SKU 新批次一键下载携带 assetId', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.ensureProject.mockResolvedValue('project-1');
    mocks.resolveModelKey.mockResolvedValue('model-key');
    mocks.downloadUrlsAsZip.mockResolvedValue({ packed: 2, failed: [] });
  });

  it('轮询回填后下载条目带 assetId，签名失效时才能按 id 换签', async () => {
    mocks.start.mockImplementation(({ params }: { params: { skuName: string } }) =>
      Promise.resolve({ taskId: `task-${params.skuName}`, label: params.skuName }),
    );
    mocks.pollToResult.mockImplementation((taskId: string) =>
      Promise.resolve(
        taskId === 'task-SKU 1'
          ? { status: 'succeeded', url: '/signed/sku-1.png', assetId: 'asset-1' }
          : { status: 'succeeded', url: '/signed/sku-2.png', assetId: 'asset-2' },
      ),
    );

    const prependGallery = vi.fn();
    const { result } = renderHook(() => {
      const batch = useSkuBatch({ pollSignal: null as unknown as AbortSignal, prependGallery });
      const downloadZip = useSkuDownload();
      return { batch, downloadZip };
    });

    await act(async () => {
      await result.current.batch.submit(
        [],
        { ratio: '1:1', resolution: '1024' },
        {
          template: { id: 'asset-template', url: '/uploads/template.png', name: '模板' },
          regions: [{ id: 'region-1', type: 'rect', x: 0, y: 0, width: 0.5, height: 0.5 }],
          items: [
            {
              key: 1,
              name: 'SKU 1',
              variants: { 'region-1': { regionId: 'region-1', instruction: '' } },
            },
            {
              key: 2,
              name: 'SKU 2',
              variants: { 'region-1': { regionId: 'region-1', instruction: '' } },
            },
          ],
        },
      );
    });

    await waitFor(() => expect(result.current.batch.batchItems).toHaveLength(2));
    expect(result.current.batch.batchItems.map((item) => item.status)).toEqual([
      'succeeded',
      'succeeded',
    ]);

    await act(async () => {
      await result.current.downloadZip(
        result.current.batch.batchItems.filter((item) => item.status === 'succeeded' && item.url),
      );
    });

    expect(mocks.downloadUrlsAsZip).toHaveBeenCalledTimes(1);
    const [, files] = mocks.downloadUrlsAsZip.mock.calls[0] as [
      string,
      Array<{ name: string; url: string; assetId?: string }>,
    ];
    expect(files).toHaveLength(2);
    expect(files.every((file) => typeof file.assetId === 'string' && file.assetId.length > 0)).toBe(
      true,
    );
    expect(files.map((file) => file.assetId)).toEqual(['asset-1', 'asset-2']);
  });
});
