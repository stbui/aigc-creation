import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Minus,
  Plus,
  RotateCw,
  X,
} from 'lucide-react';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { downloadAsset, triggerDownload } from '../lib/download';
import { safeFileSegment, urlExtension } from '../domain/media';
import { MAX_ZOOM, MIN_ZOOM, ZOOM_STEP } from '../lib/lightboxViewport';
import { useLightboxViewport } from './useLightboxViewport';
import { Button } from '../ui';
import type { ImageLightboxProps } from './imageLightboxTypes';
import {
  IV_ACTION,
  IV_ACTION_DANGER,
  IV_ACTION_SPAN,
  IV_BAR,
  IV_CLOSE,
  IV_DOWNLOAD,
  IV_DOWNLOAD_TEXT,
  IV_FAILED,
  IV_FAILED_BUTTON,
  IV_FAILED_STRONG,
  IV_HINT,
  IV_IMG,
  IV_IMG_LOADED,
  IV_IMG_QUARTER_TURN,
  IV_META,
  IV_NAV,
  IV_NAV_NEXT,
  IV_NAV_PREV,
  IV_PROMPT,
  IV_PROMPT_HEAD,
  IV_PROMPT_HEAD_BUTTON,
  IV_PROMPT_HEAD_STRONG,
  IV_PROMPT_P,
  IV_ROOT,
  IV_ROTATE,
  IV_SPINNER,
  IV_STAGE,
  IV_STAGE_DRAGGING,
  IV_STAGE_PINCHING,
  IV_STAGE_ZOOMED,
  IV_ZOOM,
  IV_ZOOM_BUTTON,
  IV_ZOOM_VALUE,
} from './imageLightboxClasses';

/**
 * 生成图大图查看器。
 *
 * 整屏暗色查看器：
 *   - 适应屏幕（object-fit: contain），按原始比例完整显示，不裁切；
 *   - 点击图片 / 滚轮 / 工具条都能放大到 1~4 倍，放大后可拖拽查看局部；
 *   - ←/→ 翻页，Esc 关闭，R 旋转；底部显示序号与业务元信息。
 *
 * 只负责展示与缩放，不改动调用方的数据 —— 图片列表与当前索引都从外部传入，
 * 换图（`index` 变化）时自动复位缩放，避免把上一张的位移带到下一张。
 *
 * 交互约定：
 *   - 预加载左右相邻两张，翻页无需等待下载；
 *   - 加载中有提示，失败可原地重试（签名过期 / 文件清理都能自愈一次）；
 *   - 滚轮/点击缩放以**光标为锚点**，触屏支持双指缩放；
 *   - 支持 90° 顺时针旋转，旋转后按可视区域重新适配；
 *   - 拖拽有边界约束，放大后内容始终留在视野内；
 *   - 未放大时左右滑动翻页（触屏），已放大时单指滑动改为拖拽视图；
 *   - 点击图片切换适应/2 倍预览，点击黑色背景关闭查看器。
 *
 * 2026-11-15 分层：交互状态机在 `useLightboxViewport`，几何计算在
 * `lib/lightboxViewport`，本文件只保留结构与按钮。
 */
export type { LightboxItem } from './imageLightboxTypes';

/**
 * 下载文件名：取原图地址的文件名主干，带上条目 id 尾 6 位（按 id 不是地址时）。
 *
 * 扩展名跟地址走（`urlExtension`）；厂商直链常没有后缀，回落到 png。
 */
function downloadFilenameOf(item: { id: string }, url: string): string {
  const path = url.split(/[?#]/)[0];
  const name = path.split('/').pop() ?? '';
  const dot = name.lastIndexOf('.');
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const idTail = /[/:]/.test(item.id) ? '' : item.id.slice(-6);
  const base = safeFileSegment([stem || 'image', idTail].filter(Boolean).join('-')) || 'image';
  return `${base}.${urlExtension(url, 'png')}`;
}

export function ImageLightbox({
  items,
  index,
  onIndexChange,
  onClose,
  ariaLabel = '生成图片预览',
  renderActions,
  onItemContextMenu,
}: ImageLightboxProps) {
  const item = items[index];
  const {
    zoom,
    offset,
    rotation,
    dragging,
    pinching,
    imgState,
    retryNonce,
    src,
    stageRef,
    imgRef,
    go,
    zoomBy,
    rotate,
    resetView,
    retry,
    onImageLoad,
    onImageError,
    stageHandlers,
  } = useLightboxViewport({ items, index, item, onIndexChange, onClose });

  const [promptOpen, setPromptOpen] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);
  /** 正在准备下载（可能要先刷新签名 / 拉取二进制） */
  const [downloading, setDownloading] = useState(false);

  /**
   * 下载原图。
   *
   * 查看器里停留久了签名会过期，裸 `<a href download>` 只会下到一个 410 页面。
   * 统一走 `downloadAsset`：带 `assetId` 时它会在取 blob 失败后换一次新签名再重试。
   * CORS 未放行的云端地址（blob 拉取被拒）退回直链 —— 与改造前一样至少能下。
   */
  const download = async () => {
    if (!item || downloading) return;
    const target = item;
    const href = src || target.url;
    const filename = downloadFilenameOf(target, href);
    setDownloading(true);
    try {
      await downloadAsset(href, filename, target.assetId);
    } catch {
      triggerDownload(href, filename);
    } finally {
      setDownloading(false);
    }
  };

  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  /*
   * 换图时收起「已复制」反馈（提示词面板的展开态保留）。
   * 与视口复位同属派生状态：在渲染期做，避免用户先看到一帧属于上一张的「已复制」。
   */
  const [copiedFor, setCopiedFor] = useState(item?.id);
  if (copiedFor !== item?.id) {
    setCopiedFor(item?.id);
    setPromptCopied(false);
  }

  /*
   * 打开时把焦点交给关闭按钮，关闭时还给打开前的元素。
   * 查看器虽然全屏，但底部操作、翻页和提示词面板都会产生多个焦点目标，不能
   * 让 Tab 穿透到背后的页面；关闭时仍恢复打开前的焦点。
   */
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => previous?.focus?.();
  }, []);

  // Tab / Shift+Tab 只在查看器内部循环，避免键盘用户误操作背后的页面。
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const focusable = Array.from(
        root.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) {
        event.preventDefault();
        closeRef.current?.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    root.addEventListener('keydown', onKeyDown);
    return () => root.removeEventListener('keydown', onKeyDown);
  }, [promptOpen]);

  // 打开期间锁住页面滚动；弹层宽度补偿由共享 hook 处理。
  useBodyScrollLock(Boolean(item));

  if (!item) return null;

  const meta = [
    items.length > 1 ? `${index + 1} / ${items.length}` : null,
    ...(item.meta ?? []),
  ].filter(Boolean) as string[];

  const copyPrompt = async () => {
    if (!item.prompt) return;
    try {
      await navigator.clipboard.writeText(item.prompt);
      setPromptCopied(true);
    } catch {
      setPromptCopied(false);
    }
  };

  return (
    <div
      ref={rootRef}
      className={IV_ROOT}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <Button
        ref={closeRef}
        variant="ghost"
        className={IV_CLOSE}
        aria-label="关闭预览"
        title="关闭（Esc）"
        onClick={onClose}
      >
        <X size={20} className="size-[20px]" />
      </Button>

      {items.length > 1 && (
        <>
          <Button
            variant="ghost"
            className={`${IV_NAV} ${IV_NAV_PREV}`}
            aria-label="上一张"
            title="上一张（←）"
            onClick={() => go(-1)}
          >
            <ChevronLeft size={22} className="size-[22px]" />
          </Button>
          <Button
            variant="ghost"
            className={`${IV_NAV} ${IV_NAV_NEXT}`}
            aria-label="下一张"
            title="下一张（→）"
            onClick={() => go(1)}
          >
            <ChevronRight size={22} className="size-[22px]" />
          </Button>
        </>
      )}

      <div
        ref={stageRef}
        className={`${IV_STAGE} ${zoom > 1 ? IV_STAGE_ZOOMED : ''} ${dragging ? IV_STAGE_DRAGGING : ''} ${pinching ? IV_STAGE_PINCHING : ''} ${rotation % 180 !== 0 ? IV_IMG_QUARTER_TURN : ''}`}
        onContextMenu={(e) => {
          if (!onItemContextMenu) return;
          e.preventDefault();
          onItemContextMenu({ x: e.clientX, y: e.clientY }, index);
        }}
        {...stageHandlers}
      >
        <img
          key={`${item.id}-${retryNonce}`}
          ref={imgRef}
          data-viewer-img="1"
          src={src}
          alt={item.alt ?? '生成图片预览'}
          draggable={false}
          decoding="async"
          fetchPriority="high"
          className={`${IV_IMG} ${imgState === 'loaded' ? IV_IMG_LOADED : ''}`}
          onLoad={onImageLoad}
          onError={onImageError}
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom}) rotate(${rotation}deg)`,
          }}
        />

        {/* 加载态: 与缩略图同款淡底, 不闪白; 失败态给出可点重试的原因提示 */}
        {imgState === 'loading' && (
          <span className={IV_HINT} role="status">
            <span className={IV_SPINNER} aria-hidden="true" />
            正在加载原图…
          </span>
        )}
        {imgState === 'failed' && (
          <div className={IV_FAILED} role="alert" onClick={(e) => e.stopPropagation()}>
            <strong className={IV_FAILED_STRONG}>原图加载失败</strong>
            <span>链接可能已过期或文件已被清理，可先重新加载一次。</span>
            <Button variant="ghost" className={IV_FAILED_BUTTON} onClick={retry}>
              重新加载
            </Button>
          </div>
        )}
      </div>

      <div className={IV_BAR} onClick={(e) => e.stopPropagation()}>
        <span className={IV_META} aria-live="polite">
          {meta.join(' · ')}
        </span>
        <div className={IV_ZOOM}>
          <Button
            variant="ghost"
            className={IV_ZOOM_BUTTON}
            aria-label="缩小"
            title="缩小（-）"
            disabled={zoom <= MIN_ZOOM}
            onClick={() => zoomBy(-ZOOM_STEP)}
          >
            <Minus size={16} />
          </Button>
          <Button
            variant="ghost"
            className={`${IV_ZOOM_BUTTON} ${IV_ZOOM_VALUE}`}
            aria-label={
              zoom === 1 ? '适应窗口' : `当前缩放 ${Math.round(zoom * 100)}%，点击适应窗口`
            }
            title="适应窗口（0）"
            onClick={resetView}
          >
            {zoom === 1 ? '适应' : `${Math.round(zoom * 100)}%`}
          </Button>
          <Button
            variant="ghost"
            className={IV_ZOOM_BUTTON}
            aria-label="放大"
            title="放大（+）"
            disabled={zoom >= MAX_ZOOM}
            onClick={() => zoomBy(ZOOM_STEP)}
          >
            <Plus size={16} />
          </Button>
        </div>
        <Button
          variant="ghost"
          className={IV_ROTATE}
          aria-label={`顺时针旋转图片${rotation ? `，当前 ${rotation}°` : ''}`}
          aria-keyshortcuts="R"
          title="顺时针旋转 90°（R）"
          onClick={rotate}
        >
          <RotateCw size={15} className="size-[15px]" />
        </Button>
        <Button
          variant="ghost"
          className={IV_DOWNLOAD}
          aria-label="下载原图"
          title="下载原图"
          disabled={downloading}
          onClick={() => void download()}
        >
          <Download size={15} />
          <span className={IV_DOWNLOAD_TEXT}>{downloading ? '准备中…' : '下载原图'}</span>
        </Button>
        {item.prompt && (
          <Button
            variant="ghost"
            className={IV_ACTION}
            aria-label={promptOpen ? '收起提示词' : '查看提示词'}
            aria-expanded={promptOpen}
            onClick={() => setPromptOpen((open) => !open)}
          >
            <FileText size={15} className="size-[15px]" />
            <span className={IV_ACTION_SPAN}>提示词</span>
          </Button>
        )}
        {renderActions?.(index)}
      </div>

      {item.prompt && promptOpen && (
        <div
          className={IV_PROMPT}
          role="region"
          aria-label="生成提示词"
          onClick={(e) => e.stopPropagation()}
        >
          <div className={IV_PROMPT_HEAD}>
            <strong className={IV_PROMPT_HEAD_STRONG}>生成提示词</strong>
            <Button
              variant="ghost"
              className={IV_PROMPT_HEAD_BUTTON}
              onClick={() => void copyPrompt()}
            >
              {promptCopied ? (
                <Check size={14} className="size-[14px]" />
              ) : (
                <Copy size={14} className="size-[14px]" />
              )}
              {promptCopied ? '已复制' : '复制'}
            </Button>
          </div>
          <p className={IV_PROMPT_P}>{item.prompt}</p>
        </div>
      )}
    </div>
  );
}
