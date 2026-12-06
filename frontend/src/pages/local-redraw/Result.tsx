import { Download, Maximize2, RefreshCw, X } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

import {
  ImageCompare,
  ResultMedia,
  ToolEmptyState,
  ToolGeneratingState,
  type ToolAsset,
  type ToolResult,
  RD_RESULT_CANVAS_WRAP,
  RD_RESULT_DOWNLOAD,
  RD_RESULT_IMAGE,
  RD_RESULT_PREVIEW,
  RD_RESULT_STAGE,
  RD_STAGE_ACTIONS,
  RD_STAGE_MAIN,
  RD_STAGE_TOPBAR,
} from './components';
import { taskErrorText } from './utils';

const RESULT_PANE =
  'flex h-full min-h-0 min-w-0 flex-col [@media(max-width:900px)]:h-auto [@media(max-width:900px)]:min-h-[480px]';
const FAILURE_PANE =
  'flex min-h-0 flex-1 flex-col gap-4 rounded-[var(--radius-panel)] bg-card p-4';
const FAILURE_HEADER =
  'flex items-center justify-between gap-3 [@media(max-width:640px)]:flex-col [@media(max-width:640px)]:items-stretch';
const FAILURE_ACTIONS = 'flex items-center gap-2 [@media(max-width:640px)]:justify-end';
const ACTION_BUTTON =
  'inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-[var(--radius-control)] border border-[var(--brand)] bg-[var(--card-bg)] px-2.5 text-xs leading-[18px] text-[color:var(--brand)] enabled:hover:bg-[var(--brand-bg)] disabled:cursor-not-allowed disabled:opacity-50';
const FAILURE_CARD =
  'flex min-h-[280px] flex-1 flex-col items-center justify-center gap-2 rounded-[var(--radius-panel)] bg-[var(--page-bg)] p-6 text-center';
const FAILURE_ICON =
  'grid size-10 place-items-center rounded-full bg-[var(--warn-bg)] text-[color:var(--warn-text)]';
const FAILURE_TITLE = 'm-0 text-sm font-semibold text-[color:var(--wb-text)]';
const FAILURE_DESC = 'm-0 max-w-[420px] text-xs leading-5 text-[color:var(--text-desc)]';

interface LocalRedrawResultProps {
  title: string;
  desc: string;
  emptyDesc: string;
  capability: string;
  submitting: boolean;
  results: ToolResult[];
  images: ToolAsset[];
  generatingAspect: number;
  sourcePane: ReactNode;
  onPreview: (url: string) => void;
  onRegenerate: () => void;
  onReannotate: () => void;
}

/**
 * 局部重绘结果栏。
 *
 * 成功结果沿用画布舞台，并把原图与重绘结果叠成可拖拽对比；失败结果展示真实
 * 错误码文案，同时保留重新标注与重新生成入口。未出结果时保留标注画布，避免
 * 提交或确定性拒绝后丢失用户已经画好的遮罩。
 */
export function LocalRedrawResult({
  title,
  desc,
  emptyDesc,
  capability,
  submitting,
  results,
  images,
  generatingAspect,
  sourcePane,
  onPreview,
  onRegenerate,
  onReannotate,
}: LocalRedrawResultProps) {
  const sourceImage = images[0];
  const succeededResult = results.find((result) => result.status === 'succeeded' && result.url);
  const failedResult =
    results.find((result) => result.status === 'failed') ??
    results.find((result) => result.status === 'succeeded' && !result.url);
  const fallbackPane = sourcePane ?? (
    <ToolEmptyState
      title={title}
      desc={desc || emptyDesc}
      capability={capability}
    />
  );

  if (!succeededResult?.url && !failedResult) {
    return (
      <section data-slot="tool-result-pane" className={RESULT_PANE}>
        {submitting && !sourceImage ? (
          <ToolGeneratingState tip="正在重绘，请稍候…" />
        ) : (
          fallbackPane
        )}
      </section>
    );
  }

  if (failedResult && !succeededResult?.url) {
    return (
      <section data-slot="tool-result-pane" className={RESULT_PANE}>
        <div data-slot="tool-result-body" className={FAILURE_PANE}>
          <div className={FAILURE_HEADER}>
            <span className="text-sm font-semibold text-[color:var(--wb-text)]">生成结果</span>
            <div className={FAILURE_ACTIONS}>
              <button
                type="button"
                className={ACTION_BUTTON}
                disabled={submitting}
                onClick={onReannotate}
              >
                重新标注
              </button>
              <button
                type="button"
                className={ACTION_BUTTON}
                disabled={submitting}
                onClick={onRegenerate}
              >
                <RefreshCw size={14} />
                重新生成
              </button>
            </div>
          </div>
          <div data-testid="tool-result-failed" className={FAILURE_CARD} role="alert">
            <span className={FAILURE_ICON}>
              <X size={20} aria-hidden />
            </span>
            <p className={FAILURE_TITLE}>生成失败</p>
            <p className={FAILURE_DESC}>{taskErrorText(failedResult.errorCode)}</p>
          </div>
        </div>
      </section>
    );
  }

  const result = succeededResult!;
  const resultUrl = result.url!;
  const aspect =
    result.width && result.height
      ? result.width / result.height
      : generatingAspect > 0
        ? generatingAspect
        : 1;

  return (
    <section data-slot="tool-result-pane" className={RESULT_PANE}>
      <div className={RD_RESULT_STAGE} data-testid="redraw-result-stage">
        <div className={RD_STAGE_TOPBAR}>
          <div className={RD_STAGE_ACTIONS}>
            <button type="button" disabled={submitting} onClick={onReannotate}>
              重新标注
            </button>
            <button type="button" disabled={submitting} onClick={onRegenerate}>
              <RefreshCw size={14} />
              重新生成
            </button>
          </div>
        </div>
        <div className={RD_STAGE_MAIN}>
          <div
            className={RD_RESULT_CANVAS_WRAP}
            style={{ '--redraw-image-aspect': aspect } as CSSProperties}
          >
            {sourceImage ? (
              <div className="relative size-full">
                <ImageCompare
                  beforeUrl={sourceImage.url}
                  afterUrl={resultUrl}
                  afterAssetId={result.assetId}
                  beforeLabel="原图"
                  afterLabel="重绘后"
                  fill
                  className="size-full cursor-default"
                />
                <button
                  type="button"
                  className="absolute right-2.5 top-2.5 z-[7] grid size-8 cursor-zoom-in place-items-center rounded-full border border-[var(--media-overlay-control-border)] bg-[var(--media-overlay-control-strong)] text-[color:var(--on-brand)] hover:bg-[var(--brand)]"
                  aria-label={`预览${title}结果`}
                  onClick={() => onPreview(resultUrl)}
                >
                  <Maximize2 size={15} aria-hidden />
                </button>
              </div>
            ) : (
              <button
                type="button"
                className={RD_RESULT_PREVIEW}
                aria-label={`预览${title}结果`}
                onClick={() => onPreview(resultUrl)}
              >
                <ResultMedia
                  url={resultUrl}
                  assetId={result.assetId}
                  modality={result.modality}
                  alt={`${title}结果`}
                  className={RD_RESULT_IMAGE}
                  priority
                />
              </button>
            )}
            <a
              className={RD_RESULT_DOWNLOAD}
              href={resultUrl}
              download
              target="_blank"
              rel="noreferrer"
              aria-label={`下载${title}结果`}
              title="下载"
            >
              <Download size={16} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
