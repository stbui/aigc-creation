import { memo, useMemo, useState } from 'react';
import { CircleAlert, Images } from 'lucide-react';

import { toAbsoluteUrl } from './api';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  ImageLightbox,
  Alert,
  AlertDescription,
  Skeleton,
  ToolWorkflowSteps,
  type LightboxItem,
} from './components';
import type { GalleryItem, UploadedImage } from './hooks';
import {
  downloadAsset,
  downloadExtension,
  downloadUrlsAsZip,
  resolveDownloadUrl,
  splitCloneAssetIds,
  shanghaiDateStamp,
  splitCloneInputs,
  taskErrorText,
  triggerDownload,
  type PolledResult,
} from './utils';
import { useApp } from '../../ui';
import {
  VC_RESULT_BODY,
  VC_RESULT_EMPTY,
  VC_RESULT_LIST,
  VC_RESULT_LOADING,
  VC_RESULT_LOADING_GRID,
  VC_RESULT_PANE,
} from './classes';
import {
  ResultRow,
  previewItemsOf,
  sourceExtension,
  type CompareRow,
  type CompareState,
} from './ResultRow';

interface PreviewState {
  items: LightboxItem[];
  index: number;
}

/**
 * 爆款复刻「创作结果」对照列表 —— 右栏「创作结果」页签的内容。
 *
 * 复刻页真正需要被比较的是三张图：上传的商品图、被复刻的参考图、最终生成图。
 * 因此这里不再只铺生成图缩略图，而是按任务逐行陈列完整的「上传图 → 参考图 →
 * 生成图」链路；任务生成中和历史回看沿用同一视觉结构。
 *
 * 与商品详情 / 商品主图的右栏共用同一套外壳：`OutputTabsPane` + 白卡结果区，
 * 本文件只负责复刻页特有的对照行与预览，页签落位与取数都在 `page.tsx`。
 *
 * 数据口径：
 * - 历史任务的输入顺序由后端保留为 `[商品图..., 参考图]`，从 `inputUrls` 末位拆参考图；
 * - 用户点击生成后，本次任务使用表单里当前的商品图与参考图；
 * - 生成成功的任务由 `gallery.prepend` 立刻进入首行，不等待历史列表重新拉取。
 */
export interface ResultListProps {
  items: GalleryItem[];
  loading: boolean;
  /** 加载失败信息；非空时保留已有列表并提示 */
  error?: string | null;
  submitting: boolean;
  images: UploadedImage[];
  reference: UploadedImage | null;
  /** 本次提交的结果；只在生成中 / 失败时补一行 */
  result: PolledResult | null;
  /** 本次任务 id；失败任务已被 gallery 收录后不再重复渲染占位行与失败提示 */
  currentTaskId?: string | null;
  onDelete: (item: GalleryItem) => void;
  onUseAsReference: (item: GalleryItem) => void;
  /** 重新生成：把这次历史生成的参数回填到左栏（与商品主图 / 商品详情一致） */
  onRegenerateRow?: (item: GalleryItem) => void;
}

function ResultListImpl({
  items,
  loading,
  error,
  submitting,
  images,
  reference,
  result,
  currentTaskId,
  onDelete,
  onUseAsReference,
  onRegenerateRow,
}: ResultListProps) {
  const [preview, setPreview] = useState<PreviewState | null>(null);
  /** 正在打包下载的批次 key，防止重复点击生成多个 zip */
  const [downloadingRow, setDownloadingRow] = useState<string | null>(null);
  const { message } = useApp();

  const historyRows = useMemo<CompareRow[]>(() => {
    return items.map((item) => {
      const inputs = splitCloneInputs(item.inputUrls);
      const ids = splitCloneAssetIds(item);
      const state: CompareState = item.url
        ? 'ready'
        : item.status === 'failed' || item.status === 'cancelled'
          ? 'failed'
          : 'generating';
      return {
        key: item.id,
        item,
        productUrls: inputs.productUrls,
        referenceUrl: inputs.referenceUrl,
        outputUrl: item.url,
        productAssetIds: ids.productAssetIds,
        referenceAssetId: ids.referenceAssetId,
        outputAssetId: item.assetId,
        state,
        caption: item.caption,
        createdAt: item.createdAt,
      };
    });
  }, [items]);

  const resultInGallery =
    result?.status === 'succeeded' &&
    Boolean(result.url) &&
    items.some((item) => item.url === result.url);
  /*
   * 失败任务现在也会进 gallery（与商品主图 / 商品详情同口径）。gallery 轮询到
   * 这条正式失败行后，占位行和顶部失败提示都要撤下，否则同一次失败显示两次。
   */
  const failedInGallery =
    result?.status === 'failed' &&
    Boolean(currentTaskId && items.some((item) => item.id === currentTaskId));
  const showFailureNotice = result?.status === 'failed' && !failedInGallery;
  // 成功后由 gallery.prepend 插入的正式记录承接展示；当前行只负责生成中、
  // 失败态，以及结果先于列表更新时的短暂兜底。未点击生成前不展示当前输入。
  const showCurrent =
    submitting ||
    (result?.status === 'failed' && !failedInGallery) ||
    (result?.status === 'succeeded' && !resultInGallery);
  const currentRow = useMemo<CompareRow>(() => {
    // 商品图地址与素材 id 从同一份过滤结果派生，避免一条缺 url 时按下标错位
    const productImages = images.filter((image) => Boolean(image.url));
    return {
      key: 'current',
      productUrls: productImages.map((image) => image.url),
      referenceUrl: reference?.url || null,
      referenceAssetId: reference?.id,
      outputUrl: result?.status === 'succeeded' ? result.url || '' : '',
      productAssetIds: productImages.map((image) => image.id),
      outputAssetId: result?.status === 'succeeded' ? result.assetId : undefined,
      state: submitting
        ? 'generating'
        : result?.status === 'failed'
          ? 'failed'
          : result?.status === 'succeeded'
            ? 'ready'
            : 'idle',
    };
  }, [images, reference, result, submitting]);

  const rows = showCurrent ? [currentRow, ...historyRows] : historyRows;
  const showStarter = !loading && rows.length === 0;

  const openPreview = (row: CompareRow, id: string) => {
    const list = previewItemsOf(row);
    const index = list.findIndex((item) => item.id === id);
    if (index >= 0) setPreview({ items: list, index });
  };

  /**
   * 带素材 id 的下载：先按 id 刷新签名再拉 blob；云端签名地址不带 CORS 头
   * 时 blob 拉取会失败 —— 退回直链，不把原本能下的一次点击变成报错。
   */
  const downloadWithFallback = async (url: string, filename: string, assetId?: string) => {
    if (!assetId) {
      triggerDownload(url, filename);
      return;
    }
    try {
      await downloadAsset(url, filename, assetId);
    } catch {
      try {
        triggerDownload(await resolveDownloadUrl(url, assetId), filename);
      } catch {
        message.error('下载失败，请刷新页面后重试');
      }
    }
  };

  /**
   * 生成图单张下载：带产出素材 id，签名过期时换一次地址再拉。
   *
   * 旧实现直接 `triggerDownload(签名地址)`，页面停留超过签名有效期后点下载
   * 只会得到 403 且无任何提示。
   */
  const download = (row: CompareRow) => {
    const item = row.item;
    if (!item?.url) return;
    const ext = downloadExtension(item.format);
    void downloadWithFallback(
      toAbsoluteUrl(item.url) ?? item.url,
      `viral-clone-${item.id.slice(-6)}.${ext}`,
      row.outputAssetId,
    );
  };

  /** 打包下载「商品图 + 参考图 + 生成图」；单张时直下，多张走 ZIP（与批次卡一致）。 */
  const downloadRow = async (row: CompareRow) => {
    if (downloadingRow) return;
    // ZIP 也带 assetId：任一张签名过期时按素材刷新，而不是整包失败
    const files = [
      ...row.productUrls.map((url, index) => ({
        name: `01-商品上传图-${index + 1}.${sourceExtension(url)}`,
        url,
        assetId: row.productAssetIds?.[index],
      })),
      ...(row.referenceUrl
        ? [
            {
              name: `02-参考图.${sourceExtension(row.referenceUrl)}`,
              url: row.referenceUrl,
              assetId: row.referenceAssetId,
            },
          ]
        : []),
      ...(row.outputUrl
        ? [
            {
              name: `03-生成图.${downloadExtension(row.item?.format)}`,
              url: row.outputUrl,
              assetId: row.outputAssetId,
            },
          ]
        : []),
    ];
    if (files.length === 0) return;

    const absolute = (url: string) => toAbsoluteUrl(url) ?? url;
    if (files.length === 1) {
      const file = files[0];
      const filename = `viral-clone-${row.key.slice(-6)}-${file.name}`;
      // 单张同样走刷新链路：图片换签重拉，视频/大文件验签后直链
      if (file.assetId) {
        await downloadWithFallback(absolute(file.url), filename, file.assetId);
        return;
      }
      triggerDownload(absolute(file.url), filename);
      return;
    }

    setDownloadingRow(row.key);
    try {
      const outcome = await downloadUrlsAsZip(
        `viral-clone-${shanghaiDateStamp()}.zip`,
        files.map((file) => ({ name: file.name, url: absolute(file.url), assetId: file.assetId })),
      );
      if (outcome.failed.length > 0) {
        message.warning(
          `已打包 ${outcome.packed} 张，${outcome.failed.length} 张下载失败`,
          outcome.failed.map((file) => file.name).join('、'),
        );
      }
    } catch {
      // 云端资源未开放 CORS 时 fetch 打包会失败；退回逐张下载，不阻断用户。
      files.forEach((file, index) => {
        window.setTimeout(() => triggerDownload(absolute(file.url), file.name), index * 180);
      });
    } finally {
      setDownloadingRow(null);
    }
  };

  /** 单格下载（商品图 / 参考图），与生成图的下载按钮同口径。 */
  const downloadSource = (url: string, name: string, assetId?: string) => {
    void downloadWithFallback(toAbsoluteUrl(url) ?? url, name, assetId);
  };

  return (
    <section className={VC_RESULT_PANE}>
      <div className={VC_RESULT_BODY}>
        {error && (
          <Alert variant="destructive">
            <CircleAlert aria-hidden />
            <AlertDescription>历史生成图片加载失败：{error}</AlertDescription>
          </Alert>
        )}
        {showFailureNotice && (
          <Alert variant="destructive">
            <CircleAlert aria-hidden />
            <AlertDescription>
              本次生成失败：{taskErrorText(result.errorCode)}，可调整后重新生成
            </AlertDescription>
          </Alert>
        )}

        {loading && rows.length === 0 ? (
          <div className={VC_RESULT_LOADING} role="status" aria-label="正在加载复刻结果">
            <div className={VC_RESULT_LOADING_GRID} aria-hidden>
              <Skeleton className="aspect-square rounded-lg" />
              <Skeleton className="aspect-square rounded-lg" />
              <Skeleton className="aspect-square rounded-lg" />
            </div>
            <span>正在加载复刻记录…</span>
          </div>
        ) : showStarter ? (
          <Empty className={VC_RESULT_EMPTY}>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Images />
              </EmptyMedia>
              <EmptyTitle>上传商品图和参考图开始复刻</EmptyTitle>
              <EmptyDescription>
              每次生成都会保留一组「商品上传图 → 参考图 → 生成图片」对照，方便回看与继续调整。
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <ToolWorkflowSteps />
            </EmptyContent>
          </Empty>
        ) : (
          <div className={VC_RESULT_LIST}>
            {rows.map((row) => (
              <ResultRow
                key={row.key}
                row={row}
                downloadingRow={downloadingRow}
                onPreview={openPreview}
                onDownload={download}
                onDownloadRow={(next) => void downloadRow(next)}
                onDownloadSource={downloadSource}
                onDelete={onDelete}
                onUseAsReference={onUseAsReference}
                onRegenerateRow={onRegenerateRow}
              />
            ))}
          </div>
        )}
      </div>

      {preview && preview.items.length > 0 && (
        <ImageLightbox
          items={preview.items}
          index={Math.min(preview.index, preview.items.length - 1)}
          ariaLabel="爆款复刻对照预览"
          onIndexChange={(index) => setPreview((prev) => (prev ? { ...prev, index } : prev))}
          onClose={() => setPreview(null)}
        />
      )}
    </section>
  );
}

/**
 * memo: 左栏表单每敲一个字都会重渲染整页, 而对照行只随 `items` / 本次结果变化 ——
 * 历史行 (三张大图 + 操作钮) 不该跟着输入节奏逐帧重建。
 * 前提是页面把 `onDelete` / `onUseAsReference` 做成稳定引用。
 */
export const ResultList = memo(ResultListImpl);
