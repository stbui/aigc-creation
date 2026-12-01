import type { ReactNode } from 'react';

import { BatchResultList } from './BatchResultList';
import {
  PD_RESULT_CARD_TITLE,
  PD_RESULT_CARD_TITLE_STRONG,
  PD_RESULT_CARD_TITLE_TIME,
  PD_RESULT_META_CHIP,
  PD_RESULT_STATUS,
  PD_RESULT_STATUS_DONE,
  PD_RESULT_STATUS_FAILED,
  PD_RESULT_STATUS_PARTIAL,
  PD_RESULT_STATUS_PROCESSING,
} from './batchResultListClasses';
import {
  formatBatchDate,
  resultStatusOf,
  type BatchCardRow,
} from './batchResult';
import type { GalleryItem } from '../hooks/useResultGallery';

/**
 * 批次结果「卡片」列表 —— 商品详情 / 商品主图共用。
 *
 * 一次生成 = 一张卡：标题（商品名 + 时间）/ 参数摘要 / 原图 / 各格产出。
 * 与 `BatchResultList` 的职责分工：
 *   - `BatchResultList` 负责行、格、下载、删除、重新生成等交互；
 *   - 本文件只提供两页完全一致的卡片信息编排（标题与参数行），
 *     页面差异只剩单格名称 `labelOf` 与下载前缀。
 *
 * 2026-11-12 抽取：商品主图要求右栏与商品详情一致，若各自复制一份
 * 标题 / 参数 / 状态渲染，两页很快会再次分叉（三份拷贝曾是 833 行）。
 */
export interface BatchResultCardListProps<Row extends BatchCardRow> {
  rows: Row[];
  loading: boolean;
  /** 加载失败信息；非空时保留已有列表并提示 */
  error?: string | null;
  emptyTitle: string;
  emptyDesc?: string;
  emptyChildren?: ReactNode;
  /** 删除一次生成（批次内全部任务） */
  onDeleteRow: (items: GalleryItem[]) => void;
  /** 重新生成：把这次生成的参数回填到页面表单 */
  onRegenerateRow?: (row: Row) => void;
  /** 单格名称（模块名 / 主图变体名） */
  labelOf: (item: GalleryItem) => string;
  /** 下载文件名前缀 */
  downloadNamePrefix: string;
}

const META_KEYS = ['resolution', 'ratio', 'platform', 'country', 'language'] as const;

const STATUS_TONE_CLASS: Record<string, string> = {
  processing: PD_RESULT_STATUS_PROCESSING,
  done: PD_RESULT_STATUS_DONE,
  partial: PD_RESULT_STATUS_PARTIAL,
  failed: PD_RESULT_STATUS_FAILED,
};

export function BatchResultCardList<Row extends BatchCardRow>({
  rows,
  loading,
  error,
  emptyTitle,
  emptyDesc,
  emptyChildren,
  onDeleteRow,
  onRegenerateRow,
  labelOf,
  downloadNamePrefix,
}: BatchResultCardListProps<Row>) {
  return (
    <BatchResultList
      rows={rows}
      loading={loading}
      error={error}
      emptyTitle={emptyTitle}
      emptyDesc={emptyDesc}
      emptyChildren={emptyChildren}
      onDeleteRow={onDeleteRow}
      onRegenerateRow={onRegenerateRow}
      downloadNamePrefix={downloadNamePrefix}
      labelOf={labelOf}
      layout="card"
      cellLabelOf={(item) => labelOf(item)}
      renderRowTitle={(row) => (
        <div className={PD_RESULT_CARD_TITLE}>
          <strong
            className={`${PD_RESULT_CARD_TITLE_STRONG} u-font-16`}
            title={`商品：${row.productName || '未命名商品'}`}
          >
            商品：{row.productName || '未命名商品'}
          </strong>
          <time className={`${PD_RESULT_CARD_TITLE_TIME} u-font-12`} dateTime={row.createdAt}>
            {formatBatchDate(row.createdAt) || '时间未知'}
          </time>
        </div>
      )}
      renderRowMeta={(row) => {
        const status = resultStatusOf(row.cells);
        return (
          <>
            {META_KEYS.map((key) =>
              row.meta?.[key] ? (
                <span className={`${PD_RESULT_META_CHIP} u-font-12`} key={key}>
                  {row.meta[key]}
                </span>
              ) : null,
            )}
            <span
              className={`${PD_RESULT_STATUS} u-font-12 ${STATUS_TONE_CLASS[status.tone] ?? ''}`}
            >
              {status.label}
            </span>
          </>
        );
      }}
      renderSourceCaption={() => null}
    />
  );
}
