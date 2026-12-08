import { useState } from 'react';
import { Download, Film, LoaderCircle, TriangleAlert } from 'lucide-react';

import { downloadAsset, triggerDownload } from '../../lib/download';
import type { ToolAsset, ToolResult } from './components';
import type { CapabilityParam } from './constants';
import {
  Badge,
  Button,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  ResultMedia,
} from './components';
import { VIDEO_DOWNLOAD_NAME } from './constants';
import {
  formatDuration,
  videoConfigSummary,
  videoTaskErrorText,
  type VideoParamValues,
} from './utils';

interface VideoResultPaneProps {
  source: ToolAsset | null;
  result: ToolResult | null;
  submitting: boolean;
  params: readonly CapabilityParam[];
  submittedValues: VideoParamValues;
  currentValues: VideoParamValues;
}

/**
 * 图生视频右侧工作区。
 *
 * 三态必须明确分开：
 * - 未提交：有首帧时展示首帧，没有时展示创作引导；
 * - 生成中：保留视频画幅骨架，明确任务已提交；
 * - 成功/失败：播放真实视频并提供一键下载，或如实展示失败原因。
 *
 * 视频结果必须走共享 `ResultMedia` 的 `<video>` 分支，不能按图片渲染。
 *
 * 2026-11-30 页面样式表删除后的结构改写：
 *   - 失败态由自绘图标块改为 `Empty` + `EmptyHeader`（警告色图标放进 `EmptyMedia`）；
 *   - 生成中保留轨道与转圈，但循环动画走 Tailwind 的 `animate-spin`，
 *     不再为页面注册 `image-to-video-spin` 关键帧；
 *   - 参数摘要胶囊改用 `Badge variant="secondary"`，首个标签用品牌浅底强调；
 *   - 下载从自绘 `<a>` 改为 `Button`（见下）。
 *
 * 2026-12-07 下载改走 `downloadAsset`：裸 `<a href={result.url} download>` 在
 * 签名过期后只会下到一个 410 页面。带 `assetId` 时先取 blob，失败后换一次新签名
 * 再重试；CORS 未放行的云端地址退回直链，与改造前一样至少能下。
 */
const RESULT_CARD =
  'flex flex-1 min-w-0 min-h-0 flex-col gap-4 rounded-[var(--radius-panel)] bg-[radial-gradient(circle_at_82%_6%,var(--video-result-glow),transparent_28%),var(--card-bg)] p-[18px] max-[640px]:p-3.5';

const STATUS_BASE =
  'inline-flex h-6 items-center rounded-full px-2.25 text-xs leading-6 transition-colors';

const CHIP = 'h-6 gap-1 rounded-full px-2.25 text-xs leading-6 font-normal';

export function VideoResultPane({
  source,
  result,
  submitting,
  params,
  submittedValues,
  currentValues,
}: VideoResultPaneProps) {
  const succeeded = result?.status === 'succeeded' && Boolean(result.url);
  const failed = result?.status === 'failed';
  const summary = videoConfigSummary(params, succeeded ? submittedValues : currentValues);
  const duration = formatDuration(result?.durationMs);
  /** 正在准备下载（可能要先刷新签名 / 拉取二进制） */
  const [downloading, setDownloading] = useState(false);

  /**
   * 下载视频。
   *
   * 页面停留久了签名会过期，裸 `<a href download>` 只会下到一个 410 页面。
   * 统一走 `downloadAsset`：带 `assetId` 时它会在取 blob 失败后换一次新签名
   * 再重试。CORS 未放行的云端地址（blob 拉取被拒）退回直链。
   */
  const download = async () => {
    if (!result?.url || downloading) return;
    const { url, assetId } = result;
    setDownloading(true);
    try {
      await downloadAsset(url, VIDEO_DOWNLOAD_NAME, assetId);
    } catch {
      triggerDownload(url, VIDEO_DOWNLOAD_NAME);
    } finally {
      setDownloading(false);
    }
  };

  const statusClass = succeeded
    ? 'bg-[var(--success-bg)] text-[color:var(--success-text)]'
    : submitting
      ? 'bg-[var(--brand-bg)] text-[color:var(--brand-hover)]'
      : 'bg-[var(--surface)] text-[color:var(--text-desc)]';

  return (
    <section
      className="pk-result-pane overflow-hidden rounded-[var(--radius-panel)] bg-[var(--card-bg)] max-[901px]:min-h-[480px]"
      aria-label="视频生成结果"
    >
      <div className={RESULT_CARD}>
        <div className="flex items-center justify-between gap-4">
          <div className="grid gap-px">
            <span className="text-xs leading-3.5 font-bold tracking-[0.13em] text-[color:var(--brand)]">
              AI VIDEO
            </span>
            <h2 className="m-0 text-base leading-6 font-bold text-[color:var(--wb-text)]">
              视频预览
            </h2>
          </div>
          <span className={`${STATUS_BASE} ${statusClass}`} role="status" aria-live="polite">
            {succeeded ? '已生成' : submitting ? '生成中' : failed ? '生成失败' : '待生成'}
          </span>
        </div>

        {submitting && !result ? (
          <div
            className="grid place-items-center rounded-[14px] border border-[var(--border-soft)] bg-[radial-gradient(circle_at_50%_45%,var(--video-loading-glow),transparent_32%),var(--surface)]"
            aria-live="polite"
          >
            <div className="relative grid justify-items-center gap-2 p-8 text-center">
              <span
                className="absolute -top-6 size-[110px] animate-spin rounded-full border border-dashed border-[var(--video-loading-ring)] motion-reduce:animate-none"
                aria-hidden
              />
              <LoaderCircle
                size={34}
                className="animate-spin text-[color:var(--brand)]"
                aria-hidden
              />
              <strong className="text-[15px] leading-6 font-bold text-[color:var(--wb-text)]">
                正在生成视频
              </strong>
              <p className="m-0 text-xs leading-5 text-[color:var(--text-desc)]">
                任务已提交，完成后会自动显示在这里。
              </p>
            </div>
          </div>
        ) : failed ? (
          <Empty className="flex-1 gap-0 border-0 p-0" role="alert">
            <EmptyMedia className="mb-2.75 grid size-[52px] place-items-center rounded-full bg-[var(--warn-bg)] text-[color:var(--warn-text)]">
              <TriangleAlert size={24} aria-hidden />
            </EmptyMedia>
            <EmptyHeader className="gap-1.75">
              <EmptyTitle className="text-[15px] leading-6 font-bold text-[color:var(--wb-text)]">
                视频生成失败
              </EmptyTitle>
              <EmptyDescription className="text-xs leading-5 text-[color:var(--text-desc)]">
                {videoTaskErrorText(result.errorCode)}
              </EmptyDescription>
              <EmptyDescription className="text-xs leading-5 text-[color:var(--text-desc)]">
                本次失败会自动按平台规则处理积分退款，可直接修改参数后重试。
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : succeeded && result.url ? (
          <div className="flex flex-col gap-3">
            <div className="min-h-[260px] flex-1 overflow-hidden rounded-xl bg-[var(--surface-ink)] max-[901px]:min-h-[300px]">
              <ResultMedia
                url={result.url}
                assetId={result.assetId}
                modality="video"
                alt="图生视频生成结果"
                className="block size-full max-h-[min(64vh,640px)] object-contain"
              />
            </div>
            <div className="flex items-center justify-between gap-3.5 max-[640px]:flex-col max-[640px]:items-start">
              <div className="flex flex-wrap justify-start gap-1.5">
                <Badge
                  variant="secondary"
                  className={`${CHIP} bg-[var(--brand-bg)] text-[color:var(--brand-hover)]`}
                >
                  <Film size={14} aria-hidden />
                  视频
                </Badge>
                {summary.map((item) => (
                  <Badge key={item} variant="secondary" className={CHIP}>
                    {item}
                  </Badge>
                ))}
                {duration && (
                  <Badge variant="secondary" className={CHIP}>
                    {duration}
                  </Badge>
                )}
              </div>
              <Button
                type="button"
                className="inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-[var(--radius-control)] bg-[var(--brand)] px-3.5 text-xs font-semibold text-[color:var(--on-brand)] no-underline hover:bg-[var(--brand-hover)] disabled:cursor-wait disabled:opacity-70 max-[640px]:w-full max-[640px]:justify-center"
                aria-label="一键下载"
                disabled={downloading}
                onClick={() => void download()}
              >
                <Download size={15} aria-hidden />
                {downloading ? '准备中…' : '一键下载'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-[18px] p-[18px] max-[640px]:px-0 max-[640px]:py-3">
            <div
              className={`relative grid aspect-video w-[min(620px,82%)] place-items-center overflow-hidden rounded-[14px] border border-[var(--tool-border-7)] bg-[radial-gradient(circle_at_50%_42%,var(--video-preview-glow),transparent_38%),linear-gradient(145deg,var(--tool-surface-brand-2),var(--surface))] max-[901px]:w-[min(620px,92%)] max-[640px]:w-full${
                source
                  ? ''
                  : ' before:absolute before:size-[150px] before:rounded-full before:border before:border-dashed before:border-[var(--video-preview-ring)] before:blur-[2px] before:content-[""] after:absolute after:size-[88px] after:rounded-full after:border after:border-[var(--video-preview-ring-soft)] after:content-[""]'
              }`}
            >
              {source ? (
                <img src={source.url} alt="图生视频首帧预览" className="size-full object-contain" />
              ) : (
                <span
                  className="relative z-1 grid size-[70px] place-items-center rounded-full bg-[var(--card-bg)] text-[color:var(--brand)] shadow-[var(--shadow-brand-3)]"
                  aria-hidden
                >
                  <Film size={34} />
                </span>
              )}
              <i
                className="absolute right-4 bottom-3.5 size-2.25 rounded-full bg-[var(--brand-light)] shadow-[0_0_0_6px_var(--video-status-dot-shadow)]"
                aria-hidden
              />
            </div>
            <div className="grid gap-1 text-center">
              <h3 className="m-0 text-[15px] leading-6 font-bold text-[color:var(--wb-text)]">
                {source ? '首帧已就绪' : '把静态画面变成动态视频'}
              </h3>
              <p className="m-0 max-w-[520px] text-xs leading-5 text-[color:var(--text-desc)]">
                {source
                  ? '填写动态描述并选择运动幅度、时长与分辨率，生成结果将在这里播放。'
                  : '上传一张图片作为首帧，描述希望画面如何运动，即可生成短视频。'}
              </p>
            </div>
            {summary.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1.5">
                {summary.map((item) => (
                  <Badge key={item} variant="secondary" className={CHIP}>
                    {item}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
