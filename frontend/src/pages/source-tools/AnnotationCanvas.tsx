import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';

interface Point { x: number; y: number }

interface Stroke { points: Point[]; size: number }
interface Box { left: number; top: number; width: number; height: number }
interface Marks { strokes: Stroke[]; box?: Box }
const empty: Marks = { strokes: [] };

function rectangle(start: Point, end: Point): Box {
  return {
    left: Math.min(start.x, end.x), top: Math.min(start.y, end.y),
    width: Math.abs(end.x - start.x), height: Math.abs(end.y - start.y),
  };
}

export function AnnotationCanvas({ imageUrl, mode, onMarksChange, regionLabel = '文字' }: {
  imageUrl?: string;
  mode: 'mask' | 'text-region';
  onMarksChange?: (count: number) => void;
  regionLabel?: string;
}) {
  return <ImageMarks key={`${mode}:${imageUrl ?? ''}`} imageUrl={imageUrl} mode={mode}
    onMarksChange={onMarksChange} regionLabel={regionLabel} />;
}

function ImageMarks({ imageUrl, mode, onMarksChange, regionLabel }: Parameters<typeof AnnotationCanvas>[0]) {
  const [history, setHistory] = useState<Marks[]>([empty]);
  const [cursor, setCursor] = useState(0);
  const [brushSize, setBrushSize] = useState(24);
  const [draft, setDraft] = useState<Stroke | null>(null);
  const pointer = useRef<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const marks = history[cursor];
  const count = marks.strokes.length + (marks.box ? 1 : 0);
  const painting = mode === 'mask';
  const box = !painting && draft ? rectangle(draft.points[0], draft.points[draft.points.length - 1]) : marks.box;
  const strokes = painting && draft ? [...marks.strokes, draft] : marks.strokes;
  useEffect(() => { onMarksChange?.(count); }, [count, onMarksChange]);

  function commit(next: Marks) {
    const updated = [...history.slice(0, cursor + 1), next].slice(-51);
    setHistory(updated);
    setCursor(updated.length - 1);
  }
  function point(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const clamp = (v: number) => Math.min(100, Math.max(0, v));
    return {
      x: clamp((event.clientX - bounds.left) * 100 / Math.max(1, bounds.width)),
      y: clamp((event.clientY - bounds.top) * 100 / Math.max(1, bounds.height)),
    };
  }
  function begin(event: PointerEvent<HTMLDivElement>) {
    if (!loaded || showOriginal || event.button !== 0 || pointer.current !== null) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointer.current = event.pointerId;
    setDraft({ size: brushSize, points: [point(event)] });
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    if (pointer.current !== event.pointerId) return;
    const next = point(event);
    setDraft((prev) => prev && ({ ...prev, points: painting ? [...prev.points, next] : [prev.points[0], next] }));
  }
  function cancel(event: PointerEvent<HTMLDivElement>) {
    if (pointer.current !== event.pointerId) return;
    pointer.current = null;
    setDraft(null);
  }
  function end(event: PointerEvent<HTMLDivElement>) {
    if (pointer.current !== event.pointerId || !draft) return;
    const last = point(event);
    cancel(event);
    if (painting) {
      commit({ strokes: [...marks.strokes, { ...draft, points: [...draft.points, last] }] });
    } else {
      const selection = rectangle(draft.points[0], last);
      const bounds = event.currentTarget.getBoundingClientRect();
      if (selection.width * bounds.width >= 200 && selection.height * bounds.height >= 200) {
        commit({ strokes: [], box: selection });
      }
    }
  }
  return (
    <div className={`source-tool-annotation-shell${mode === "text-region" ? " source-tool-annotation-shell--extract" : ""}`}>
      {imageUrl ? (
        <div className="source-tool-annotation-stage" style={{ width: 'fit-content', maxWidth: '100%', height: 'auto', minHeight: 0, aspectRatio: 'auto', marginInline: 'auto', padding: 0, touchAction: 'none' }}
          onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel} onLostPointerCapture={cancel}>
          <img src={imageUrl} alt="待标记原图" draggable={false} onLoad={() => setLoaded(true)} onError={() => setFailed(true)}
            style={{ display: 'block', width: 'auto', height: 'auto', maxWidth: '100%', maxHeight: '52vh', position: 'static' }} />
          {!showOriginal && <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {strokes.map((stroke, index) => (
              <polyline key={index} style={{ strokeWidth: stroke.size, strokeLinecap: 'round', strokeLinejoin: 'round' }}
                vectorEffect="non-scaling-stroke" points={stroke.points.map((pt) => `${pt.x},${pt.y}`).join(' ')} />
            ))}
            {box && <rect x={box.left} y={box.top} width={box.width} height={box.height} />}
          </svg>}
        </div>
      ) : <div className="source-tool-annotation-canvas" aria-label="局部标记画布"><span>{regionLabel === '印花' ? '请先在上方上传印花商品图' : '先添加图片，再在预览区域标记'}</span></div>}
      {mode === "text-region" && <div className="source-tool-annotation-preview" aria-label="提取预览"><span>—</span></div>}
      {failed && <p role="alert">图片加载失败，请更换图片后重新标记。</p>}
      <div className="source-tool-annotation-controls" style={{ flexWrap: 'wrap' }}>
        <p role="status">{painting ? `已标记 ${count} 笔` : marks.box ? `已框选${regionLabel}区域` : `拖动框选${regionLabel}区域`}</p>
        <div className="source-tool-annotation-actions" style={{ flexWrap: 'wrap' }}>
          {painting && (
              <span className="source-tool-annotation-brush">
                笔刷
                {[12, 24, 36].map((size) => (
                  <button
                    key={size}
                    type="button"
                    className={brushSize === size ? 'is-selected' : undefined}
                    aria-pressed={brushSize === size}
                    onClick={() => setBrushSize(size)}
                  >
                    {size}
                  </button>
                ))}
              </span>
          )}
          <button type="button" disabled={!!draft || cursor === 0 || showOriginal} onClick={() => setCursor(cursor - 1)}>
            {painting && count ? '撤销一笔' : '撤销'}
          </button>
          <button type="button" disabled={!!draft || cursor >= history.length - 1 || showOriginal} onClick={() => setCursor(cursor + 1)}>重做</button>
          <button type="button" disabled={!!draft || !count || showOriginal} onClick={() => commit(empty)}>清除标记</button>
          <button type="button" disabled={!!draft || !count} aria-pressed={showOriginal} onClick={() => setShowOriginal(!showOriginal)}>
            {showOriginal ? '显示标记' : '查看原图'}
          </button>
        </div>
      </div>
    </div>
  );
}
