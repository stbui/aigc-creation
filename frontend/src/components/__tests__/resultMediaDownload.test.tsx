import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { UiProvider } from '../../ui';
import type { GalleryItem } from '../../hooks/useResultGallery';
import { downloadFileName } from '../batchResult';
import { ResultGalleryPane } from '../ResultGalleryPane';
import { downloadFilenameOf } from '../../pages/multi-image-fusion/utils';

/**
 * 下载命名与结果媒体（Item 55 收口点）。
 *
 * 后端 `Asset.format` 存的是**完整 mime**（`image/png` / `video/mp4`）。
 * 旧实现只去掉前导点，于是批次下载、结果栏下载、历史下载都会产出
 * `*.image/png` 这种文件名 —— 文件名里带斜杠，浏览器会把目录层级吞掉。
 *
 * 这里锁住三处消费点：
 *   1. `batchResult.downloadFileName`（详情图 / 商品主图 / 带货图文共用）；
 *   2. `ResultGalleryPane` 右键「下载图片」；
 *   3. 多图融合只有 URL 时的扩展名兜底。
 *
 * 同时锁住**裸扩展名不被改写**：既有页面与用例按 `.jpeg` 断言，
 * 统一口子不能顺手把 `jpeg` 归一成 `jpg`。
 */

function item(over: Partial<GalleryItem> & Pick<GalleryItem, 'id'>): GalleryItem {
  return {
    url: '/uploads/a.png',
    status: 'succeeded',
    params: { batchId: 'b1', batchIndex: 1 },
    ...over,
  } as GalleryItem;
}

describe('batchResult.downloadFileName', () => {
  it('mime 格式不进文件名', () => {
    const name = downloadFileName(
      item({ id: 'abcdef123456', format: 'image/png' }),
      '首屏图',
      'product-detail',
    );
    expect(name).toBe('product-detail-首屏图-123456.png');
    expect(name).not.toContain('/');
  });

  it('裸扩展名原样保留（既有页面按 .jpeg 断言）', () => {
    expect(
      downloadFileName(item({ id: 'abcdef123456', format: 'jpeg' }), '首屏图', 'main-image'),
    ).toBe('main-image-首屏图-123456.jpeg');
  });

  it('缺格式兜底 png，不猜 jpg', () => {
    expect(downloadFileName(item({ id: 'abcdef123456' }), '首屏图', 'demo')).toBe(
      'demo-首屏图-123456.png',
    );
  });

  it('标签里的路径字符被清洗，空格保留', () => {
    expect(
      downloadFileName(item({ id: 'abcdef123456', format: 'image/webp' }), 'SKU 白底/正面', 'kit'),
    ).toBe('kit-SKU 白底-正面-123456.webp');
  });
});

describe('ResultGalleryPane 下载图片', () => {
  it('右键下载用统一命名，且 mime 不进文件名', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(
      <UiProvider>
        <ResultGalleryPane
          title="全部生成图"
          items={[item({ id: 'generated000042', format: 'image/png' })]}
          loading={false}
          emptyTitle="还没有生成图"
          onRefresh={() => undefined}
          onDelete={() => undefined}
          downloadNamePrefix="generated"
        />
      </UiProvider>,
    );

    fireEvent.contextMenu(screen.getByRole('button', { name: '查看生成图片大图' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: '下载图片' }));

    await waitFor(() => expect(click).toHaveBeenCalled());
    const anchor = click.mock.instances[0] as HTMLAnchorElement;
    expect(anchor.download).toBe('generated-000042.png');
    click.mockRestore();
  });
});

describe('multi-image-fusion 下载命名', () => {
  it('厂商链接没有后缀时用 jpg 兜底', () => {
    expect(downloadFilenameOf(0, '/uploads/generated/7elj4w')).toBe('multi-fusion-1.jpg');
  });

  it('签名参数不被当成扩展名', () => {
    expect(
      downloadFilenameOf(1, 'https://cdn.example.com/a/b.png?X-Amz-Signature=abc123'),
    ).toBe('multi-fusion-2.png');
  });
});
