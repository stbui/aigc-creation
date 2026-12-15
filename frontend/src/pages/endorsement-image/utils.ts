import { countGenerations as countGenerationsOf, type ProductBatchRow, buildProductBatchRows } from '../../components/batchResult';
import type { GalleryItem, UploadedImage } from './api';

export function textParam(params: Record<string, unknown>, key: string): string | undefined {
  const value = params[key];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

export function arrayImagesOf(item: GalleryItem): UploadedImage[] {
  return (item.inputAssets ?? [])
    .filter((asset) => asset.url)
    .map((asset, index) => ({
      id: asset.id,
      url: asset.url,
      name: asset.name || `上传图片 ${index + 1}`,
    }));
}

export function captionOf(params: Record<string, unknown>): string | undefined {
  const value = params.outputIndex;
  return typeof value === 'number' || (typeof value === 'string' && value.trim()) ? `代言图 ${value}` : undefined;
}

export function labelOf(item: GalleryItem): string {
  return item.caption || captionOf(item.params ?? {}) || '代言图';
}

export function countGenerations(items: GalleryItem[]): number {
  return countGenerationsOf(items);
}

export type ResultRow = ProductBatchRow;
export function resultRowsOf(items: GalleryItem[]): ResultRow[] {
  return buildProductBatchRows(items);
}
