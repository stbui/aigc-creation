import { Download, RefreshCw, X } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { taskErrorText } from '../lib/constants';
import { urlExtension } from '../domain/media';
import { downloadAsset, resolveDownloadUrl, triggerDownload } from '../lib/download';
import { useApp } from '../ui';
import {
  RD_RESULT_CANVAS_WRAP,
  RD_RESULT_DOWNLOAD,
  RD_RESULT_IMAGE,
  RD_RESULT_PREVIEW,
  RD_RESULT_STAGE,
  RD_STAGE_ACTIONS,
  RD_STAGE_MAIN,
  RD_STAGE_TOPBAR,
} from './redrawClasses';
import { ImageCompare } from './ImageCompare';
import { ProductCardGenerating, ProductCardResult } from './ToolResultCards';
import { ResultMedia, formatDuration } from './ResultMedia';
import { ToolEmptyState, ToolGeneratingState } from './ToolEmptyState';
import type { ToolAsset, ToolResult, ToolResultCompare } from './toolShellTypes';

const RESULT_ACTIONS = 'flex gap-2';
const RESULT_REGEN =
  'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-soft)] bg-card px-3 text-xs text-brand enabled:hover:border-[var(--brand-light)] enabled:hover:bg-[var(--brand-bg)] disabled:cursor-not-allowed disabled:opacity-50';
const RESULT_BODY =
  'flex min-h-0 flex-1 flex-col gap-4 rounded-[var(--radius-panel)] bg-card p-4';
const RESULT_TOOLBAR =
  'flex items-center justify-between gap-3 [@media(max-width:640px)]:flex-col [@media(max-width:640px)]:items-stretch [@media(max-width:640px)]:gap-2';
const RESULT_TITLE =
  'flex items-center gap-2 whitespace-nowrap text-sm leading-[22px] font-semibold text-[color:var(--wb-text)]';
const RESULT_COUNT =
  'shrink-0 whitespace-nowrap rounded-[var(--radius-pill)] bg-[var(--surface)] px-2 py-px text-xs font-normal leading-5 text-[color:var(--text-desc)]';
const RESULT_SCROLL =
  'flex min-h-0 flex-1 items-start justify-center overflow-y-auto px-2 pb-2';
const RESULT_GRID = 'grid w-full justify-items-start gap-4';
const RESULT_GRID_MULTI =
  'grid w-full grid-cols-[repeat(auto-fill,minmax(300px,1fr))] items-stretch gap-4 [@media(max-width:640px)]:grid-cols-1';
const RESULT_CARD =
  'flex w-[min(460px,100%)] flex-col overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-3)] bg-card';
const RESULT_MEDIA =
  'grid place-items-center overflow-hidden bg-page [&_img]:block [&_img]:h-auto [&_img]:w-full';
const RESULT_FAILED =
  'flex flex-col items-center justify-center gap-1.5 overflow-hidden bg-page p-4 text-center text-xs text-[color:var(--text-desc)]';
const RESULT_PREVIEW =
  'block w-full cursor-zoom-in border-0 bg-transparent p-0';
const RESULT_META = 'flex flex-col gap-0.5 px-2.5 pt-2 pb-1.5';
const RESULT_VARIANT =
  'flex items-center gap-1.5 text-xs font-semibold text-[color:var(--wb-text)]';
const RESULT_PARAMS = 'text-xs text-[color:var(--text-desc)]';
const RESULT_DOWNLOAD =
  'mt-auto w-full cursor-pointer border-x-0 border-b-0 border-t border-[var(--surface)] bg-transparent px-2.5 py-1.5 text-center text-xs text-brand no-underline hover:bg-[var(--brand-bg)]';

/**
 * 工具页右栏的「结果三态」。
 *
 * 2026-11-14 从 `ToolShell` 抽出。三态必须分开（2026-10-20 修）：
 * 此前只有「有结果 / 没结果」两态, 而提交任务时 `useToolTask.run` 会先
 * `setResult(null)`, 于是结果栏在生成期间整块退回空态插画, 文案还写着
 * 「提交任务后，生成结果将在此处展示」—— 用户明明已经点了生成, 却看到
 * "你还没提交"。这是**欺骗性 UI**: 慢模型(数秒到数十秒)下尤其刺眼, 用户会
 * 以为按钮没生效而重复点击。现在: 生成中 → 骨架占位; 失败 → 失败卡;
 * 成功 → 结果图; 都没发生 → 空态。
 */
interface Props {
  title: string;
  desc: string;
  emptyDesc: string;
  capability: string;
  submitting: boolean;
  /** 结果数组（已由主壳归一化，空数组表示无结果）。 */
  results: ToolResult[];
  /** 已上传的图片位：`sourcePane` 的函数形态要读它当画布底图。 */
  images: ToolAsset[];
  resultView?: 'default' | 'product-card' | 'canvas';
  generatingAspect?: number;
  resultTag?: string;
  resultBadge?: string;
  resultActions?: ReactNode;
  resultCompare?: ToolResultCompare;
  sourcePane?: ReactNode | ((images: ToolAsset[]) => ReactNode);
  keepSourceWhileSubmitting?: boolean;
  emptyVideo?: string;
  onPreview: (url: string) => void;
  onRegenerate: () => void;
}

export function ToolResultPane({
  title,
  desc,
  emptyDesc,
  capability,
  submitting,
  results,
  images,
  resultView = 'default',
  generatingAspect,
  resultTag,
  resultBadge,
  resultActions,
  resultCompare,
  sourcePane,
  keepSourceWhileSubmitting = false,
  emptyVideo,
  onPreview,
  onRegenerate,
}: Props) {
  const { message } = useApp();
  const showResult = results.length > 0;

  /**
   * 结果下载。
   *
   * 旧实现是裸 `<a href download>`：签名 URL 有有效期，页面停留超过 TTL 后
   * 点击只会得到 403，用户看到的是「点了没反应」。这里统一带 `assetId` 走
   * 换签链路 —— 图片走 `downloadAsset`（失败会按 id 刷新签名后重试一次），
   * 视频体积大不读进内存，用 `resolveDownloadUrl` 验/换签后交给浏览器流式下载。
   */
  const downloadResult = (result: ToolResult, index: number) => {
    if (!result.url) return;
    const fallback = result.modality === 'video' ? 'mp4' : 'png';
    const suffix = result.assetId?.slice(-6) ?? String(index + 1);
    const filename = `${title}-${suffix}.${urlExtension(result.url, fallback)}`;
    const start =
      result.modality === 'video'
        ? resolveDownloadUrl(result.url, result.assetId).then((fresh) =>
            triggerDownload(fresh, filename),
          )
        : downloadAsset(result.url, filename, result.assetId);
    void start.catch(() => message.error('下载失败，请刷新页面后重试'));
  };

  return (
    <section
      data-slot="tool-result-pane"
      className="flex h-full min-h-0 min-w-0 flex-col [@media(max-width:900px)]:h-auto [@media(max-width:900px)]:min-h-[480px]"
    >
      {submitting && !showResult && !keepSourceWhileSubmitting ? (
        resultView === 'product-card' ? (
          <ProductCardGenerating aspect={generatingAspect} />
        ) : (
          <ToolGeneratingState />
        )
      ) : !showResult ? (
        ((sourcePane
          ? typeof sourcePane === 'function'
            ? sourcePane(images)
            : sourcePane
          : null) ??
        (emptyVideo ? (
          <div
            data-slot="tool-empty-state"
            className="flex flex-1 items-center justify-center rounded-[var(--radius-panel)] bg-card"
          >
            <div
              data-slot="tool-empty-state-content"
              className="flex min-h-[260px] w-[360px] max-w-full flex-col items-center justify-center gap-2 px-4 text-center"
            >
              <video
                className="block aspect-square h-auto w-[min(480px,calc(100%-48px))] bg-[var(--surface-2)] object-cover"
                src={emptyVideo}
                /* 受限浏览器 (无 H.264 解码) 会报 MEDIA_ERR_SRC_NOT_SUPPORTED,
                 留下 480×480 的纯黑块; 首帧 poster 保证此时仍有内容可看。 */
                poster={emptyVideo.replace(/\.mp4$/, '-poster.jpg')}
                autoPlay
                loop
                muted
                playsInline
                aria-label={`${title}演示`}
              />
              <h3 className="m-0 text-sm leading-[22px] font-bold text-[color:var(--wb-text)]">
                {title}
              </h3>
              <p className="m-0 text-xs leading-5 text-[color:var(--text-desc)]">
                {desc || emptyDesc}
              </p>
            </div>
          </div>
        ) : (
          <ToolEmptyState title={title} desc={desc || emptyDesc} capability={capability} />
        )))
      ) : resultView === 'product-card' &&
        results.length === 1 &&
        results[0].status === 'succeeded' &&
        results[0].url ? (
        <ProductCardResult
          result={results[0]}
          title={title}
          badge={resultBadge ?? resultTag ?? `${title}结果`}
          fallbackAspect={generatingAspect}
          onPreview={() => onPreview(results[0].url!)}
        />
      ) : resultView === 'canvas' &&
        results.length === 1 &&
        results[0].status === 'succeeded' &&
        results[0].url ? (
        <div className={RD_RESULT_STAGE} data-testid="redraw-result-stage">
          <div className={RD_STAGE_TOPBAR}>
            <div className={RD_STAGE_ACTIONS}>
              {resultActions}
              <button type="button" disabled={submitting} onClick={onRegenerate}>
                <RefreshCw size={14} />
                重新生成
              </button>
            </div>
          </div>
          <div className={RD_STAGE_MAIN}>
            <div
              className={RD_RESULT_CANVAS_WRAP}
              style={
                {
                  '--redraw-image-aspect':
                    generatingAspect ||
                    (results[0].width && results[0].height
                      ? results[0].width / results[0].height
                      : 1),
                } as CSSProperties
              }
            >
              {resultCompare ? (
                <div className={`${RD_RESULT_PREVIEW} pointer-events-auto`}>
                  <ImageCompare
                    beforeUrl={resultCompare.beforeUrl}
                    afterUrl={results[0].url}
                    afterAssetId={results[0].assetId}
                    beforeLabel={resultCompare.beforeLabel}
                    afterLabel={resultCompare.afterLabel}
                    fill
                    className="size-full cursor-default"
                  />
                </div>
              ) : (
                <button
                  type="button"
                  className={RD_RESULT_PREVIEW}
                  aria-label={`预览${title}结果`}
                  onClick={() => onPreview(results[0].url!)}
                >
                  <ResultMedia
                    url={results[0].url}
                    assetId={results[0].assetId}
                    modality={results[0].modality}
                    alt={`${title}结果`}
                    className={RD_RESULT_IMAGE}
                    priority
                  />
                </button>
              )}
              <button
                type="button"
                className={RD_RESULT_DOWNLOAD}
                aria-label={`下载${title}结果`}
                title="下载"
                onClick={() => downloadResult(results[0], 0)}
              >
                <Download size={16} />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div data-slot="tool-result-body" className={RESULT_BODY}>
          <div className={RESULT_TOOLBAR}>
            <div className={RESULT_TITLE}>
              生成结果
              {resultTag && <span className={RESULT_COUNT}>{resultTag}</span>}
            </div>
            <div className={RESULT_ACTIONS}>
              {resultActions}
              <button
                type="button"
                className={RESULT_REGEN}
                disabled={submitting}
                onClick={onRegenerate}
              >
                <RefreshCw size={13} />
                重新生成
              </button>
            </div>
          </div>
          <div className={RESULT_SCROLL}>
            <div className={results.length > 1 ? RESULT_GRID_MULTI : RESULT_GRID}>
              {results.map((r, i) =>
                r.status === 'succeeded' && r.url ? (
                  <div
                    key={r.url}
                    className={`${RESULT_CARD} ${results.length > 1 ? 'w-full' : ''}`}
                  >
                    <div className={RESULT_MEDIA}>
                      {resultCompare && results.length === 1 ? (
                        <ImageCompare
                          beforeUrl={resultCompare.beforeUrl}
                          afterUrl={r.url}
                          afterAssetId={r.assetId}
                          beforeLabel={resultCompare.beforeLabel}
                          afterLabel={resultCompare.afterLabel}
                        />
                      ) : r.modality === 'video' ? (
                        <ResultMedia
                          url={r.url}
                          assetId={r.assetId}
                          modality={r.modality}
                          alt={`${title}结果 ${i + 1}`}
                        />
                      ) : (
                        <button
                          type="button"
                          className={RESULT_PREVIEW}
                          aria-label={`预览${title}结果 ${i + 1}`}
                          onClick={() => onPreview(r.url!)}
                        >
                          <ResultMedia
                            url={r.url}
                            assetId={r.assetId}
                            modality={r.modality}
                            alt={`${title}结果 ${i + 1}`}
                          />
                        </button>
                      )}
                    </div>
                    <div className={RESULT_META}>
                      <span className={RESULT_VARIANT}>{title}结果</span>
                      <span className={RESULT_PARAMS}>
                        {r.width && r.height ? `${r.width}×${r.height}` : ''}
                        {/* 视频没有宽高可显示 (Jimp 不解视频), 故显示时长 */}
                        {formatDuration(r.durationMs) ? ` · ${formatDuration(r.durationMs)}` : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      className={RESULT_DOWNLOAD}
                      onClick={() => downloadResult(r, i)}
                    >
                      下载图片
                    </button>
                  </div>
                ) : (
                  <div
                    key={`failed-${i}`}
                    className={`${RESULT_CARD} ${results.length > 1 ? 'w-full' : ''}`}
                  >
                    <div
                      data-testid="tool-result-failed"
                      className={RESULT_FAILED}
                    >
                      <X size={20} />
                      <span>生成失败：{taskErrorText(r.errorCode)}</span>
                    </div>
                  </div>
                ),
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
