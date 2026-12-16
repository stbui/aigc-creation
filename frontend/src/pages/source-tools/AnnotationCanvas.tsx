import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';

interface Point { x: number; y: number }

export function AnnotationCanvas({ imageUrl, mode }: { imageUrl?: string; mode: 'mask' | 'text-region' }) {
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [selection, setSelection] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [active, setActive] = useState<Point[] | null>(null);
  const [start, setStart] = useState<Point | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);

  const pointFrom = (event: PointerEvent<HTMLDivElement>) => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((event.clientX - rect.left) / rect.width) * 100, y: ((event.clientY - rect.top) / rect.height) * 100 };
  };
  const begin = (event: PointerEvent<HTMLDivElement>) => {
    if (!imageUrl) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointFrom(event);
    if (!point) return;
    if (mode === 'mask') setActive([point]);
    else setStart(point);
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!active && !start) return;
    const point = pointFrom(event);
    if (!point) return;
    if (mode === 'mask') setActive((current) => current ? [...current, point] : current);
    else if (start) setSelection({ left: Math.min(start.x, point.x), top: Math.min(start.y, point.y), width: Math.abs(start.x - point.x), height: Math.abs(start.y - point.y) });
  };
  const end = () => {
    if (active?.length) setStrokes((current) => [...current, active]);
    setActive(null);
    setStart(null);
  };
  const clear = () => { setStrokes([]); setSelection(null); setActive(null); setStart(null); };

  return (
    <div className="source-tool-annotation-shell">
      {imageUrl ? <div ref={frameRef} className="source-tool-annotation-stage" onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
        <img src={imageUrl} alt="待标记原图" draggable={false} />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {[...strokes, ...(active ? [active] : [])].map((stroke, index) => <polyline key={index} points={stroke.map((point) => `${point.x},${point.y}`).join(' ')} />)}
          {selection && <rect x={selection.left} y={selection.top} width={selection.width} height={selection.height} />}
        </svg>
      </div> : <div ref={frameRef} className="source-tool-annotation-canvas" aria-label="局部标记画布"><span>先添加图片，再在预览区域标记</span></div>}
      <div className="source-tool-annotation-controls">
        <p>{mode === 'mask' ? `已标记 ${strokes.length} 笔${selection ? ' · 已框选区域' : ''}` : selection ? '已框选文字区域' : '拖动框选需要替换的文字'}</p>
        <button type="button" onClick={clear} disabled={!strokes.length && !selection}>清除标记</button>
      </div>
    </div>
  );
}
