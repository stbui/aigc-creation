import type { ReactNode } from 'react';
import { cn } from '../ui';

/**
 * 画布系工具页的「未上传」空态占位：演示视频 + 标题 + 一句话说明。
 *
 * 局部重绘与去除水印两页此前各写一份、结构逐字相同（只有视频源、标题、
 * 说明与 aria 不同）。收成一处后，两页只声明自己的文案与素材。
 *
 * 与 `ToolResultPane` 的 `emptyVideo`（视频 + h3 + p）是两种口径：那是结果栏
 * 空态，走共享标题；本组件是画布中栏空态，标题字号与间距是画布舞台专用，
 * 且带 `redraw-intro` / `redraw-intro-video` 的 e2e 锚点，故不合并。
 */
export function CanvasToolIntro({
  testId,
  videoSrc,
  videoPoster,
  videoLabel,
  videoClassName,
  title,
  desc,
  ariaLabel,
  children,
}: {
  /** 外层 `data-testid`，默认 `redraw-intro` */
  testId?: string;
  videoSrc: string;
  videoPoster: string;
  /** 演示视频的无障碍名称，如「局部重绘演示」 */
  videoLabel: string;
  videoClassName?: string;
  title: string;
  desc: string;
  /** 外层无障碍名称，如「局部重绘介绍」；不传则不加 aria-label */
  ariaLabel?: string;
  /** 标题 / 说明下方的额外节点（如流程步骤条） */
  children?: ReactNode;
}) {
  return (
    <div
      className="flex-none w-[min(100%,720px)] m-auto flex flex-col items-center justify-center min-h-0 gap-8 p-6 text-center bg-transparent rounded-[var(--radius-panel)]"
      data-testid={testId ?? 'redraw-intro'}
      aria-label={ariaLabel}
    >
      <video
        className={cn(
          'block w-[480px] max-w-full flex-none h-[480px] bg-[var(--surface-2)] object-cover',
          videoClassName,
        )}
        data-testid="redraw-intro-video"
        src={videoSrc}
        poster={videoPoster}
        autoPlay
        loop
        muted
        playsInline
        aria-label={videoLabel}
      />
      <div className="flex flex-col items-center gap-2 max-w-[620px]">
        <strong className="m-0 text-sm leading-6 font-bold text-[color:var(--text-strong)]">
          {title}
        </strong>
        <p className="m-0 max-w-[692px] text-xs leading-5 text-[color:var(--text-desc)]!">{desc}</p>
        {children}
      </div>
    </div>
  );
}
