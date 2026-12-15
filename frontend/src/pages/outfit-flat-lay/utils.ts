import {
  buildProductBatchRows,
  countGenerations as countGenerationsOf,
  type ProductBatchRow,
} from '../../components/batchResult';
import type { GalleryItem } from './hooks';

export { ensureAssetsInProject } from './api';
export type { ProductBatchRow };

export function captionOf(params: Record<string, unknown>): string | undefined {
  const label = params.outputLabel;
  return typeof label === 'string' && label.trim() ? label.trim() : undefined;
}

export function labelOf(item: GalleryItem): string {
  const label = item.params?.outputLabel;
  if (typeof label === 'string' && label.trim()) return label.trim();
  return item.caption || '平铺结果';
}

export function countGenerations(items: GalleryItem[]): number {
  return countGenerationsOf(items);
}

export function buildRows(items: GalleryItem[]): ProductBatchRow[] {
  return buildProductBatchRows(items);
}

export function textParam(item: GalleryItem, key: string): string | undefined {
  const value = item.params?.[key];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

export function selectedItemsParam(values: string[]): string {
  return JSON.stringify(values);
}
