import { Download, ImagePlus, LoaderCircle, Maximize2, RotateCcw, Trash2, X } from 'lucide-react';

import { assetThumbUrl, toAbsoluteUrl } from './api';
import {
  Button,
  Badge,
  Card,
  CardContent,
  CardHeader,
  formatBatchDate,
  resultMetaOf,
  resultStatusOf,
  type LightboxItem,
  type ResultMeta,
  type ResultStatusTone,
} from './components';
import type { GalleryItem } from './hooks';
import {
  VC_COMPARE_CAPTION,
  VC_COMPARE_CAPTION_STRONG,
  VC_COMPARE_CAPTION_TEXT,
  VC_COMPARE_CARD,
  VC_COMPARE_GRID,
  VC_COMPARE_MEDIA,
  VC_COMPARE_OPEN,
  VC_COMPARE_OPEN_MASK,
  VC_COMPARE_PLACEHOLDER,
  VC_COMPARE_PLACEHOLDER_STATE,
  VC_COMPARE_STEP,
  VC_COMPARE_STEP_STATE,
  VC_FLOAT_ACTIONS,
  VC_FLOAT_ACTION_BTN,
  VC_PRODUCT_GALLERY,
  VC_PRODUCT_GALLERY_OPEN,
  VC_PRODUCT_RAIL,
  VC_PRODUCT_RAIL_OPEN,
  VC_RESULT_ACTIONS,
  VC_RESULT_DELETE,
  VC_RESULT_META_CHIP,
  VC_RESULT_META_CHIPS,
  VC_RESULT_REGENERATE,
  VC_RESULT_ROW,
  VC_RESULT_ROW_CONTENT,
  VC_RESULT_ROW_HEAD,
  VC_RESULT_ROW_MAIN,
  VC_RESULT_ROW_META,
  VC_RESULT_ROW_TITLE,
  VC_RESULT_STATUS,
  VC_SOURCE_COUNT,
  VC_SPIN,
} from './classes';

/**
 * 爆款复刻结果列表的「单行对照」。
 *
 * 2026-11-15 从 `ResultList` 抽出：主文件此前同时管取样、下载编排、
 * 空态与单行 300 行 JSX。抽成行组件后，列表只负责「有哪些行、下载怎么编排」，
 * 行自己负责「三张图各自怎么显示」。
 *
 * 一行固定三格：商品上传图 → 参考图 → 生成图。生成图按 `state` 分四种呈现
 * （成功 / 失败 / 生成中 / 未开始），另外两格缺失时给可行动的占位文案。
 */
export type CompareState = 'ready' | 'generating' | 'failed' | 'idle';

export interface CompareRow {
  key: string;
  /** 本次提交的行没有 gallery item */
  item?: GalleryItem;
  productUrls: string[];
  /** 与 `productUrls` 同序的商品图素材 id；上传位才有，历史行可能缺省 */
  productAssetIds?: string[];
  referenceUrl: string | null;
  /** 参考图素材 id；与 `referenceUrl` 配对 */
  referenceAssetId?: string;
  outputUrl: string;
  /** 生成图素材 id；签名过期时凭它换一次地址 */
  outputAssetId?: string;
  state: CompareState;
  caption?: string;
  createdAt?: string;
}

/** 行头参数摘要口径与商品主图 / 商品详情的批次卡完全一致 */
const META_KEYS: Array<keyof ResultMeta> = ['resolution', 'ratio', 'platform', 'country', 'language'];

function productNameOf(item?: GalleryItem): string {
  const name = item?.params?.productName;
  return typeof name === 'string' && name.trim() ? name.trim() : '未命名商品';
}

function statusOf(row: CompareRow): { label: string; tone: ResultStatusTone } | null {
  if (row.item) return resultStatusOf([row.item]);
  if (row.state === 'generating') return { label: '生成中', tone: 'processing' };
  if (row.state === 'failed') return { label: '生成失败', tone: 'failed' };
  return null;
}

/** 输入素材 URL 的扩展名; 拿不到时按 PNG 兜底（上传区本来就只收图片） */
export function sourceExtension(url: string): string {
  const ext = url.split('?')[0].split('.').pop()?.toLowerCase() ?? '';
  return /^[a-z0-9]{2,4}$/.test(ext) ? ext : 'png';
}

/**
 * 一行的可预览图集合：商品图 → 参考图 → 生成图，id 带行前缀以便跨行唯一定位。
 */
export function previewItemsOf(row: CompareRow): LightboxItem[] {
  const list: LightboxItem[] = [];
  row.productUrls.forEach((url, index) => {
    list.push({
      id: `${row.key}:product:${index}`,
      // 输入素材同样会签名过期：有素材 id 就带上，缺省回落地址
      assetId: row.productAssetIds?.[index] ?? url,
      url,
      alt: row.productUrls.length > 1 ? `商品上传图 ${index + 1}` : '商品上传图',
      meta: [row.productUrls.length > 1 ? `商品上传图 ${index + 1}` : '商品上传图'],
    });
  });
  if (row.referenceUrl) {
    list.push({
      id: `${row.key}:reference`,
      assetId: row.referenceAssetId ?? row.referenceUrl,
      url: row.referenceUrl,
      alt: '参考图',
      meta: ['参考图'],
    });
  }
  if (row.outputUrl) {
    list.push({
      id: `${row.key}:output`,
      assetId: row.outputAssetId ?? row.outputUrl,
      url: row.outputUrl,
      alt: row.caption ? `${row.caption}生成图片` : '生成图片',
      width: row.item?.width,
      height: row.item?.height,
      createdAt: row.createdAt,
      meta: [row.caption || '复刻生成图片'],
    });
  }
  return list;
}

interface Props {
  row: CompareRow;
  /** 正在打包下载的行 key；用于禁用并标记 aria-busy */
  downloadingRow: string | null;
  onPreview: (row: CompareRow, id: string) => void;
  onDownload: (row: CompareRow) => void;
  onDownloadRow: (row: CompareRow) => void;
  onDownloadSource: (url: string, name: string, assetId?: string) => void;
  onDelete: (item: GalleryItem) => void;
  onUseAsReference: (item: GalleryItem) => void;
  onRegenerateRow?: (item: GalleryItem) => void;
}

export function ResultRow({
  row,
  downloadingRow,
  onPreview,
  onDownload,
  onDownloadRow,
  onDownloadSource,
  onDelete,
  onUseAsReference,
  onRegenerateRow,
}: Props) {
  const isCurrent = row.key === 'current';
  const status = statusOf(row);
  // 行头参数摘要与商品主图 / 商品详情的批次卡同口径；本次行尚无任务参数
  const meta = row.item ? resultMetaOf(row.item) : null;
  const readyCount = [row.productUrls[0], row.referenceUrl, row.outputUrl].filter(Boolean).length;

  return (
    <Card data-current={isCurrent || undefined} className={VC_RESULT_ROW}>
      <CardHeader className={VC_RESULT_ROW_HEAD}>
        <div className={VC_RESULT_ROW_MAIN}>
          <div className={VC_RESULT_ROW_META}>
            {isCurrent ? (
              <strong className="text-sm font-semibold">本次复刻</strong>
            ) : (
              <strong className={VC_RESULT_ROW_TITLE} title={`商品：${productNameOf(row.item)}`}>
                商品：{productNameOf(row.item)}
              </strong>
            )}
            {row.caption && (
              <Badge variant="secondary">
                {row.caption}
              </Badge>
            )}
            {status && (
              <span data-slot="result-status" data-tone={status.tone} className={`${VC_RESULT_STATUS} u-font-12`}>
                {status.label}
              </span>
            )}
            {row.createdAt && <time dateTime={row.createdAt}>{formatBatchDate(row.createdAt)}</time>}
          </div>
          {meta && (
            <div className={VC_RESULT_META_CHIPS}>
              {META_KEYS.map((key) =>
                meta[key] ? (
                  <span className={`${VC_RESULT_META_CHIP} u-font-12`} key={key}>
                    {meta[key]}
                  </span>
                ) : null,
              )}
            </div>
          )}
        </div>
        <div className={VC_RESULT_ACTIONS}>
          {row.item && (
            <>
              {onRegenerateRow && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className={VC_RESULT_REGENERATE}
                  aria-label="重新生成这次复刻"
                  title="把这次生成的参数带回左侧"
                  onClick={() => onRegenerateRow(row.item!)}
                >
                  <RotateCcw />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon-xs"
                className={VC_RESULT_REGENERATE}
                aria-label="一键下载这次复刻的全部图片"
                title="打包下载商品图、参考图与生成图片"
                aria-busy={downloadingRow === row.key}
                disabled={readyCount === 0 || Boolean(downloadingRow)}
                onClick={() => onDownloadRow(row)}
              >
                <Download />
              </Button>
            </>
          )}
          {row.item && (
            <Button
              variant="ghost"
              size="icon-xs"
              className={VC_RESULT_DELETE}
              aria-label="删除这次复刻结果"
              title="删除这次复刻结果"
              onClick={() => onDelete(row.item!)}
            >
              <Trash2 />
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className={VC_RESULT_ROW_CONTENT}>
        <div className={VC_COMPARE_GRID}>
          <figure data-variant="product" className={VC_COMPARE_CARD}>
            <div className={VC_COMPARE_MEDIA}>
              {row.productUrls[0] ? (
                <div className={VC_PRODUCT_GALLERY}>
                  <Button
                    variant="ghost"
                    className={`${VC_COMPARE_OPEN} ${VC_PRODUCT_GALLERY_OPEN}`}
                    aria-label="查看商品上传图 1 大图"
                    title="查看商品上传图 1 大图"
                    onClick={() => onPreview(row, `${row.key}:product:0`)}
                  >
                    <img
                      src={assetThumbUrl(row.productUrls[0], 720) ?? toAbsoluteUrl(row.productUrls[0])}
                      alt="商品上传图 1"
                      loading={isCurrent ? 'eager' : 'lazy'}
                    />
                    <span className={VC_COMPARE_OPEN_MASK}>
                      <Maximize2 size={16} />
                    </span>
                  </Button>
                  {row.productUrls.length > 1 && (
                    <div className={VC_PRODUCT_RAIL} role="group" aria-label="其余商品上传图">
                      {row.productUrls.slice(1, 5).map((url, index) => (
                        <Button
                          variant="ghost"
                          className={`${VC_COMPARE_OPEN} ${VC_PRODUCT_RAIL_OPEN}`}
                          aria-label={`查看商品上传图 ${index + 2} 大图`}
                          title={`查看商品上传图 ${index + 2} 大图`}
                          key={`${row.key}:product:${index + 1}`}
                          onClick={() => onPreview(row, `${row.key}:product:${index + 1}`)}
                        >
                          <img
                            src={assetThumbUrl(url, 240) ?? toAbsoluteUrl(url)}
                            alt={`商品上传图 ${index + 2}`}
                            loading={isCurrent ? 'eager' : 'lazy'}
                          />
                          <span className={VC_COMPARE_OPEN_MASK}>
                            <Maximize2 size={12} />
                          </span>
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className={VC_COMPARE_PLACEHOLDER}>
                  <ImagePlus size={22} />
                  <span>在上传区添加商品图</span>
                </div>
              )}
              {row.productUrls.length > 1 && <span className={VC_SOURCE_COUNT}>共 {row.productUrls.length} 张</span>}
              {row.productUrls.length > 0 && (
                <div className={VC_FLOAT_ACTIONS}>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className={VC_FLOAT_ACTION_BTN}
                    aria-label="下载商品上传图"
                    title="下载商品上传图"
                    onClick={() =>
                      row.productUrls.forEach((url, index) =>
                        onDownloadSource(
                          url,
                          `viral-clone-商品上传图-${index + 1}.${sourceExtension(url)}`,
                          row.productAssetIds?.[index],
                        ),
                      )
                    }
                  >
                    <Download />
                  </Button>
                </div>
              )}
            </div>
            <figcaption className={VC_COMPARE_CAPTION}>
              <span className={`${VC_COMPARE_STEP} ${VC_COMPARE_STEP_STATE}`}>1</span>
              <span className={VC_COMPARE_CAPTION_TEXT}>
                <strong className={VC_COMPARE_CAPTION_STRONG}>商品上传图</strong>
              </span>
            </figcaption>
          </figure>

          <figure data-variant="reference" className={VC_COMPARE_CARD}>
            <div className={VC_COMPARE_MEDIA}>
              {row.referenceUrl ? (
                <Button
                  variant="ghost"
                  className={VC_COMPARE_OPEN}
                  aria-label="查看参考图大图"
                  title="查看参考图大图"
                  onClick={() => onPreview(row, `${row.key}:reference`)}
                >
                  <img
                    src={assetThumbUrl(row.referenceUrl, 720) ?? toAbsoluteUrl(row.referenceUrl)}
                    alt="参考图"
                    loading={isCurrent ? 'eager' : 'lazy'}
                  />
                  <span className={VC_COMPARE_OPEN_MASK}>
                    <Maximize2 size={16} />
                  </span>
                </Button>
              ) : (
                <div className={VC_COMPARE_PLACEHOLDER}>
                  <ImagePlus size={22} />
                  <span>在上传区添加参考图</span>
                </div>
              )}
              {row.referenceUrl && (
                <div className={VC_FLOAT_ACTIONS}>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className={VC_FLOAT_ACTION_BTN}
                    aria-label="下载参考图"
                    title="下载参考图"
                    onClick={() =>
                      onDownloadSource(
                        row.referenceUrl!,
                        `viral-clone-参考图.${sourceExtension(row.referenceUrl!)}`,
                        row.referenceAssetId,
                      )
                    }
                  >
                    <Download />
                  </Button>
                </div>
              )}
            </div>
            <figcaption className={VC_COMPARE_CAPTION}>
              <span className={`${VC_COMPARE_STEP} ${VC_COMPARE_STEP_STATE}`}>2</span>
              <span className={VC_COMPARE_CAPTION_TEXT}>
                <strong className={VC_COMPARE_CAPTION_STRONG}>参考图</strong>
              </span>
            </figcaption>
          </figure>

          <figure data-variant="output" className={VC_COMPARE_CARD}>
            <div className={VC_COMPARE_MEDIA}>
              {row.outputUrl ? (
                <>
                  <Button
                    variant="ghost"
                    className={VC_COMPARE_OPEN}
                        aria-label="查看生成图片大图"
                        title="查看生成图片大图"
                    onClick={() => onPreview(row, `${row.key}:output`)}
                  >
                    <img
                      src={assetThumbUrl(row.outputUrl, 720) ?? toAbsoluteUrl(row.outputUrl)}
                        alt={row.caption ? `${row.caption}生成图片` : '生成图片'}
                      loading={isCurrent ? 'eager' : 'lazy'}
                    />
                    <span className={VC_COMPARE_OPEN_MASK}>
                      <Maximize2 size={16} />
                    </span>
                  </Button>
                  {row.item && (
                    <div className={VC_FLOAT_ACTIONS}>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className={VC_FLOAT_ACTION_BTN}
                        aria-label="下载生成图片"
                        title="下载原图"
                        onClick={() => onDownload(row)}
                      >
                        <Download />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className={VC_FLOAT_ACTION_BTN}
                        aria-label="用作参考图"
                        title="用作下一轮参考图"
                        onClick={() => onUseAsReference(row.item!)}
                      >
                        <ImagePlus />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className={VC_FLOAT_ACTION_BTN}
                        aria-label="删除生成图片"
                        title="删除生成图片"
                        onClick={() => onDelete(row.item!)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  )}
                </>
              ) : row.state === 'failed' ? (
                <div data-state="failed" className={`${VC_COMPARE_PLACEHOLDER} ${VC_COMPARE_PLACEHOLDER_STATE}`}>
                  <X size={22} />
                  <span>生成失败</span>
                </div>
              ) : row.state === 'generating' ? (
                <div data-state="generating" className={`${VC_COMPARE_PLACEHOLDER} ${VC_COMPARE_PLACEHOLDER_STATE}`} role="status">
                  <LoaderCircle size={24} className={VC_SPIN} />
                  <span>正在复刻，请稍候…</span>
                </div>
              ) : (
                <div className={VC_COMPARE_PLACEHOLDER}>
                  <ImagePlus size={22} />
                  <span>生成后在此显示</span>
                </div>
              )}
            </div>
            <figcaption className={VC_COMPARE_CAPTION}>
              <span className={`${VC_COMPARE_STEP} ${VC_COMPARE_STEP_STATE}`}>3</span>
              <span className={VC_COMPARE_CAPTION_TEXT}>
                <strong className={VC_COMPARE_CAPTION_STRONG}>生成图片</strong>
              </span>
            </figcaption>
          </figure>
        </div>
      </CardContent>
    </Card>
  );
}
