import type { CSSProperties } from 'react';
import { Download } from 'lucide-react';
import { downloadAsset } from '../lib/download';
import { urlExtension } from '../domain/media';
import { useApp } from '../ui';
import { StateLoading } from './StateViews';
import { ResultMedia } from './ResultMedia';
import type { ToolResult } from './toolShellTypes';

/**
 * ToolShell 右栏的产品系结果卡片。
 *
 * 仅供 `ToolShell` 内部按 `resultView: 'product-card'` 渲染，不从组件目录对外
 * 暴露 —— 页面需要自定义结果栏时用 `resultPane` / `sourcePane` 注入。
 */

/** 结果卡骨架：铺满结果栏 + 按图片比例收敛的居中大图卡 */
const RESULT_MAIN =
  'grid w-full min-w-0 min-h-0 flex-1 grid-cols-[minmax(0,1fr)] border-0 rounded-none bg-transparent max-[900px]:min-h-[360px]';

const RESULT_STATE = 'flex w-full min-h-0 items-center justify-center';

const RESULT_CARD =
  'relative box-border w-[min(100%,680px)] max-w-full h-auto max-h-[calc(100%-48px)] min-h-0 m-0 overflow-hidden rounded-[var(--radius-panel)] bg-[var(--page-bg)] aspect-[var(--result-card-aspect)]';

const RESULT_CARD_NARROW = 'max-[900px]:w-full max-[900px]:max-h-none';

/**
 * 产品系单图工具（商品换色）的生成中卡片。
 *
 * 线上实拍不是一块铺满右栏的白板，而是在原图比例的位置显示一张浅灰占位卡。
 * 保持这个形状，生成完成时结果卡不会跳变尺寸。
 */
export function ProductCardGenerating({ aspect }: { aspect?: number }) {
  const ratio = aspect && Number.isFinite(aspect) && aspect > 0 ? aspect : 0.75;
  return (
    <main className={`product-retouch-result product-recolor-result ${RESULT_MAIN}`}>
      <div
        className={`${RESULT_STATE} max-[900px]:py-6`}
        style={{ '--result-card-aspect': ratio } as CSSProperties}
      >
        <div
          className={`flex items-center justify-center overflow-hidden bg-[var(--border-soft)] ${RESULT_CARD} ${RESULT_CARD_NARROW} [[data-slot=state-loading]]:box-border [[data-slot=state-loading]]:size-full [[data-slot=state-loading]]:min-h-0 [[data-slot=state-loading]]:p-6 [[data-slot=state-loading]]:text-xs [[data-slot=state-loading]]:leading-[22px] [[data-slot=state-loading]]:text-[color:var(--text-desc)] [[data-slot=state-loading-tip]]:text-xs [[data-slot=state-loading-tip]]:leading-[22px] [[data-slot=state-loading-tip]]:text-[color:var(--text-desc)] [[data-slot=state-spinner]]:size-8 [[data-slot=state-spinner]]:border-[var(--tool-border-6)] [[data-slot=state-spinner]]:border-t-[var(--tool-border-brand-3)]`}
        >
          <StateLoading tip="正在生成换色结果…" />
        </div>
      </div>
    </main>
  );
}

/** 商品换色结果卡：与线上实拍一致，只保留图片、角标和下载入口。 */
export function ProductCardResult({
  result,
  title,
  badge,
  fallbackAspect,
  onPreview,
}: {
  result: ToolResult;
  title: string;
  badge: string;
  fallbackAspect?: number;
  onPreview: () => void;
}) {
  const measured = result.width && result.height ? result.width / result.height : undefined;
  const ratio = measured || fallbackAspect || 1.5;
  const { message } = useApp();

  /**
   * 结果下载：旧实现是裸 `<a href download>`，签名 URL 过期后点击只会得到
   * 403。这里带 `assetId` 走 `downloadAsset`，拉取失败会先换一次签名再试。
   */
  const handleDownload = () => {
    if (!result.url) return;
    const fallback = result.modality === 'video' ? 'mp4' : 'png';
    const filename = `${title}-${result.assetId?.slice(-6) ?? 'result'}.${urlExtension(result.url, fallback)}`;
    void downloadAsset(result.url, filename, result.assetId).catch(() =>
      message.error('下载失败，请刷新页面后重试'),
    );
  };
  return (
    <main className={`product-retouch-result product-recolor-result ${RESULT_MAIN}`}>
      <div
        className={RESULT_STATE}
        style={{ '--result-card-aspect': ratio } as CSSProperties}
      >
        <figure className={`product-retouch-result-card ${RESULT_CARD} ${RESULT_CARD_NARROW}`}>
          <button
            type="button"
            className="block size-full cursor-zoom-in border-0 bg-transparent p-0"
            aria-label={`预览${title}结果`}
            onClick={onPreview}
          >
            <ResultMedia
              url={result.url!}
              assetId={result.assetId}
              modality={result.modality}
              alt={`${title}结果`}
              className="block size-full object-contain object-center"
            />
            <span className="absolute top-3 left-3 w-max rounded-[var(--radius-card)] bg-[var(--media-overlay-chip)] px-[9px] py-1 text-xs leading-[17.5px] text-card">
              {badge}
            </span>
          </button>
          <button
            type="button"
            className="absolute top-4 right-4 z-3 inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-[var(--radius-control)] border-0 bg-brand px-3 text-xs leading-none whitespace-nowrap text-card shadow-[var(--shadow-brand-2)] hover:bg-[var(--surface-brand-1)]"
            onClick={handleDownload}
          >
            <Download size={14} />
            下载
          </button>
        </figure>
      </div>
    </main>
  );
}
