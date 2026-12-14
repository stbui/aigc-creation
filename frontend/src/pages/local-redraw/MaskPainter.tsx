import { memo } from 'react';

import {
  type MaskPainterHandle,
  type MaskState,
  type PaintTool,
} from './constants';
import {
  BRUSH_CURSOR,
  MASK_BRUSH_STROKE,
  MASK_LAYER,
  MASK_MARK_BASE,
  MASK_MARK_BRUSH,
  MASK_MARK_ELLIPSE,
  MASK_MARK_ERASER,
  MASK_MARK_INDEX,
  MASK_MARK_INDEX_BRUSH,
  MASK_MARK_SELECTED,
  RD_FRAME_IMAGE,
  RD_MASK_OVERLAY,
  RD_MASK_OVERLAY_HAND,
  RD_MASK_STAGE,
  RD_MASK_TRANSFORM,
  cn,
  resizeHandleClass,
} from './components';
import { useMaskPainter } from './useMaskPainter';

/**
 * 遮罩画布 —— 页面侧 DOM 适配层。
 *
 * 标记、撤销栈、手势、遮罩与导出都在 `mask-sdk` 的会话里；本组件只把
 * `useMaskPainter` 返回的状态与处理器映射成 DOM：舞台适配、指针捕获、
 * 笔刷光标与可见标注层。
 *
 * 可见标注与线上实拍一致使用 DOM：矩形是可拖动、可四向缩放的透明色块，
 * 涂抹是沿采样点排列的圆点，右上编号与区域一一对应。离屏遮罩仍是唯一
 * 导出源，DOM 只负责显示和选择 —— 提交协议不因视觉层变化而改变。
 *
 * 记忆化：页面每输入一个字都会重渲染，而标注描述并不影响画布；props 全部
 * 稳定（回调由页面 useCallback 持有）时跳过整棵笔迹 DOM 的对账。
 */
export const MaskPainter = memo(function MaskPainter({
  url,
  tool,
  brush,
  zoom,
  pan,
  disabled = false,
  maxRegions,
  onPanChange,
  onRegionLimit,
  onChange,
  onNaturalSize,
  handleRef,
}: {
  url: string;
  tool: PaintTool;
  brush: number;
  zoom: number;
  pan: { x: number; y: number };
  disabled?: boolean;
  maxRegions: number;
  onPanChange: (pan: { x: number; y: number }) => void;
  onRegionLimit: () => void;
  /** 有可提交的涂抹 / 可撤回 / 可恢复 / 当前有效标注区域 */
  onChange: (state: MaskState) => void;
  /** 原图加载后回传真实像素尺寸，供外层画布按图片比例布局。 */
  onNaturalSize?: (size: { width: number; height: number }) => void;
  handleRef: { current: MaskPainterHandle | null };
}) {
  const painter = useMaskPainter({
    tool,
    brush,
    zoom,
    pan,
    disabled,
    maxRegions,
    onPanChange,
    onRegionLimit,
    onChange,
    onNaturalSize,
    handleRef,
  });
  const { marks: renderedMarks, regionIndex, dotsById, selectedId } = painter.overlay;
  const { sourceWidth, sourceHeight } = painter;

  return (
    <div
      ref={painter.stageRef}
      data-tool={tool}
      className={`${RD_MASK_STAGE} mt-0! border-0! rounded-none! bg-[var(--surface-2)]!`}
      data-testid="redraw-mask-stage"
      style={
        painter.fittedSize
          ? { width: `${painter.fittedSize.width}px`, height: `${painter.fittedSize.height}px` }
          : undefined
      }
    >
      <div
        ref={painter.transformRef}
        className={RD_MASK_TRANSFORM}
        style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom / 100})` }}
      >
        <div
          ref={painter.frameRef}
          className="relative size-full touch-none overflow-hidden bg-[var(--surface-2)]"
          data-testid="redraw-image-frame"
          onPointerMove={painter.onFramePointerMove}
          onPointerLeave={painter.onFramePointerLeave}
        >
          <img
            className={RD_FRAME_IMAGE}
            data-testid="redraw-image-frame-img"
            src={url}
            alt="待重绘的原图"
            draggable={false}
            onLoad={(event) => painter.onImageLoad(event.currentTarget)}
          />
          {/* 交互面本身不绘制内容：尺寸交给 CSS 拉伸，避免按原图尺寸分配一块空 canvas。 */}
          <canvas
            className={cn(
              RD_MASK_OVERLAY,
              tool === 'hand' && RD_MASK_OVERLAY_HAND,
              (tool === 'brush' || tool === 'eraser') && 'cursor-none',
            )}
            aria-label="在图上涂抹、框选或圈选要重绘的区域"
            data-testid="redraw-mask-overlay"
            onPointerDown={painter.onPointerDown}
            onPointerMove={painter.onPointerMove}
            onPointerUp={painter.onPointerUp}
            onPointerCancel={painter.onPointerCancel}
          />
          <div className={MASK_LAYER} aria-hidden="true">
            {renderedMarks.map((mark) => {
              const index = regionIndex.get(mark.id);
              if (mark.kind === 'stroke') {
                const dots =
                  mark.tool === 'eraser'
                    ? painter.sampleStrokeDots(mark.points, mark.width)
                    : (dotsById.get(mark.id) ?? []);
                const widthPct = (mark.width / sourceWidth) * 100;
                const first = dots[0];
                return (
                  <div key={mark.id} data-testid="mask-mark" data-selected={selectedId === mark.id ? 'true' : undefined}>
                    <span className={MASK_BRUSH_STROKE}>
                      {dots.map((point, pointIndex) => (
                        <i
                          key={pointIndex}
                          className={`${MASK_MARK_BASE} ${
                            mark.tool === 'eraser' ? MASK_MARK_ERASER : MASK_MARK_BRUSH
                          }`}
                          style={{
                            left: `${(point.x / sourceWidth) * 100}%`,
                            top: `${(point.y / sourceHeight) * 100}%`,
                            width: `${widthPct}%`,
                          }}
                        />
                      ))}
                    </span>
                    {mark.tool === 'brush' && first && index ? (
                      <span
                        className={`${MASK_MARK_INDEX} ${MASK_MARK_INDEX_BRUSH}`}
                        style={{
                          left: `${(first.x / sourceWidth) * 100}%`,
                          top: `${(first.y / sourceHeight) * 100}%`,
                        }}
                      >
                        {index}
                      </span>
                    ) : null}
                  </div>
                );
              }

              const centerX = mark.x + mark.width / 2;
              const centerY = mark.y + mark.height / 2;
              return (
                <i
                  key={mark.id}
                  data-testid="mask-mark"
                  data-selected={selectedId === mark.id ? 'true' : undefined}
                  className={`${MASK_MARK_BASE} z-10 ${
                    mark.tool === 'ellipse' ? MASK_MARK_ELLIPSE : 'rounded-[3px]'
                  }${selectedId === mark.id ? ` ${MASK_MARK_SELECTED}` : ''}`}
                  style={{
                    left: `${(centerX / sourceWidth) * 100}%`,
                    top: `${(centerY / sourceHeight) * 100}%`,
                    width: `${(mark.width / sourceWidth) * 100}%`,
                    height: `${(mark.height / sourceHeight) * 100}%`,
                  }}
                  onPointerDown={(event) =>
                    painter.beginMarkInteraction(event, mark, 'move')
                  }
                  onPointerMove={painter.onMarkPointerMove}
                  onPointerUp={painter.endMarkInteraction}
                  onPointerCancel={painter.endMarkInteraction}
                >
                  {index ? <span className={MASK_MARK_INDEX}>{index}</span> : null}
                  {selectedId === mark.id
                    ? painter.handles.map((handle) => (
                        <span
                          key={handle}
                          data-testid={`mask-handle-${handle}`}
                          className={resizeHandleClass(handle)}
                          onPointerDown={(event) =>
                            painter.beginMarkInteraction(event, mark, 'resize', handle)
                          }
                          onPointerMove={painter.onMarkPointerMove}
                          onPointerUp={painter.endMarkInteraction}
                          onPointerCancel={painter.endMarkInteraction}
                        />
                      ))
                    : null}
                </i>
              );
            })}
            {tool === 'brush' || tool === 'eraser' ? (
              <i
                ref={painter.cursorRef}
                className={BRUSH_CURSOR}
                aria-hidden="true"
                style={{ display: 'none', width: `${painter.cursorWidth}%` }}
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
});
