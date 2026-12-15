import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlignCenter, ArrowLeft, Check, ChevronDown, CircleHelp, Download, Grid3X3, Layers3, Redo2, Sparkles,
  SunMedium, Undo2, X,
} from 'lucide-react';
import { ARTBOARD_LAYERS, TEMPLATES, type TemplateRatio } from './constants';
import {
  EmptyState, Inspector, Popover, ResourceDrawer, StageElement,
} from './components';
import { useDesignEditor } from './hooks';
import type { DesignBoard, DesignDraft, DesignEditorState, DesignElement } from './types';
import './style.css';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 500);
}

function escapeXml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[character] ?? character));
}

function svgTextLines(element: DesignElement) {
  const lines = (element.text ?? '').split('\n');
  const lineHeight = (element.fontSize ?? 18) * (element.lineHeight ?? 1.2);
  const x = element.align === 'center' ? element.width / 2 : element.align === 'right' ? element.width : (element.paddingX ?? 0);
  const anchor = element.align === 'center' ? 'middle' : element.align === 'right' ? 'end' : 'start';
  const startY = (element.fontSize ?? 18) + (element.paddingY ?? 0);
  return lines.map((line, index) => `<tspan x="${x}" dy="${index === 0 ? 0 : lineHeight}">${escapeXml(line)}</tspan>`).join('');
}

function roundedRectPath(x: number, y: number, width: number, height: number, radius = 0) {
  const r = Math.min(radius, width / 2, height / 2);
  if (!r) return `M ${x} ${y} H ${x + width} V ${y + height} H ${x} Z`;
  return `M ${x + r} ${y} H ${x + width - r} Q ${x + width} ${y} ${x + width} ${y + r} V ${y + height - r} Q ${x + width} ${y + height} ${x + width - r} ${y + height} H ${x + r} Q ${x} ${y + height} ${x} ${y + height - r} V ${y + r} Q ${x} ${y} ${x + r} ${y} Z`;
}

async function exportBoard(board: DesignBoard, format: 'png' | 'jpg' | 'svg') {
  const visibleElements = board.elements.filter((element) => element.visible).sort((a, b) => a.zIndex - b.zIndex);
  if (format === 'svg') {
    const elements = visibleElements.map((element) => {
      const transform = `translate(${element.x} ${element.y}) rotate(${element.rotation} ${element.width / 2} ${element.height / 2})`;
      if (element.kind === 'image' && element.src) return `<image href="${escapeXml(element.src)}" x="0" y="0" width="${element.width}" height="${element.height}" preserveAspectRatio="xMidYMid slice" opacity="${element.opacity / 100}" transform="${transform}"/>`;
      if (element.kind === 'shape') return `<path d="${roundedRectPath(0, 0, element.width, element.height, element.borderRadius)}" fill="${escapeXml(element.fill ?? element.color ?? 'none')}" stroke="${escapeXml(element.stroke ?? 'none')}" stroke-width="${element.strokeWidth ?? 0}" opacity="${element.opacity / 100}" transform="${transform}"/>`;
      const fontSize = element.fontSize ?? 18;
      return `<text x="0" y="${fontSize}" fill="${escapeXml(element.color ?? '#111111')}"${element.backgroundColor ? ` style="paint-order:stroke;"` : ''} font-family="${escapeXml(element.fontFamily ?? 'system-ui, sans-serif')}" font-size="${fontSize}" font-weight="${element.fontWeight ?? 500}" letter-spacing="${element.letterSpacing ?? 0}" text-anchor="${element.align === 'center' ? 'middle' : element.align === 'right' ? 'end' : 'start'}" opacity="${element.opacity / 100}" transform="${transform}">${svgTextLines(element)}</text>`;
    }).join('');
  const background = board.backgroundColor ? `<rect width="100%" height="100%" fill="${escapeXml(board.backgroundColor)}" opacity="${(board.backgroundColorOpacity ?? 100) / 100}"/>` : '';
    const backgroundImage = board.backgroundImage ? `<image href="${escapeXml(board.backgroundImage)}" x="0" y="0" width="${board.width}" height="${board.height}" preserveAspectRatio="xMidYMid slice" opacity="${(board.backgroundImageOpacity ?? board.backgroundOpacity) / 100}"/>` : '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${board.width}" height="${board.height}" viewBox="0 0 ${board.width} ${board.height}">${background}${backgroundImage}${elements}</svg>`;
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `${board.name}.svg`);
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.width = board.width;
  canvas.height = board.height;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.fillStyle = board.backgroundColor;
  context.globalAlpha = (board.backgroundColorOpacity ?? 100) / 100;
  context.fillRect(0, 0, board.width, board.height);
  if (board.backgroundImage) {
    const backgroundImage = new Image();
    backgroundImage.src = board.backgroundImage;
    await new Promise<void>((resolve) => { backgroundImage.onload = () => resolve(); backgroundImage.onerror = () => resolve(); });
    if (backgroundImage.complete && backgroundImage.naturalWidth) {
      context.globalAlpha = (board.backgroundImageOpacity ?? board.backgroundOpacity) / 100;
      context.drawImage(backgroundImage, 0, 0, board.width, board.height);
    }
  }
  context.globalAlpha = 1;
  for (const element of visibleElements) {
    context.save();
    context.globalAlpha = element.opacity / 100;
    context.translate(element.x + element.width / 2, element.y + element.height / 2);
    context.rotate((element.rotation * Math.PI) / 180);
    if (element.kind === 'image' && element.src) {
      const image = new Image();
      image.src = element.src;
      await new Promise<void>((resolve) => { image.onload = () => resolve(); image.onerror = () => resolve(); });
      if (image.complete && image.naturalWidth) context.drawImage(image, -element.width / 2, -element.height / 2, element.width, element.height);
    } else if (element.kind === 'shape') {
      const x = -element.width / 2;
      const y = -element.height / 2;
      context.beginPath();
      const radius = Math.min(element.borderRadius ?? 0, element.width / 2, element.height / 2);
      if (radius) context.roundRect(x, y, element.width, element.height, radius);
      else context.rect(x, y, element.width, element.height);
      context.fillStyle = element.fill ?? element.color ?? 'transparent';
      context.fill();
      if (element.stroke) { context.lineWidth = element.strokeWidth ?? 1; context.strokeStyle = element.stroke; context.stroke(); }
    } else {
      const fontSize = element.fontSize ?? 18;
      const lineHeight = fontSize * (element.lineHeight ?? 1.2);
      const lines = (element.text ?? '').split('\n');
      context.fillStyle = element.color ?? '#111111';
      context.font = `${element.fontWeight ?? 500} ${fontSize}px ${element.fontFamily ?? 'system-ui, sans-serif'}`;
      context.textAlign = element.align ?? 'left';
      context.textBaseline = 'top';
      const x = element.align === 'center' ? 0 : element.align === 'right' ? element.width / 2 : -element.width / 2 + (element.paddingX ?? 0);
      const y = -element.height / 2 + (element.paddingY ?? 0);
      if (element.backgroundColor) {
        context.fillStyle = element.backgroundColor;
        context.beginPath();
        context.roundRect(-element.width / 2, -element.height / 2, element.width, element.height, Math.min(element.borderRadius ?? 0, element.width / 2, element.height / 2));
        context.fill();
        context.fillStyle = element.color ?? '#111111';
      }
      lines.forEach((line, index) => context.fillText(line, x, y + index * lineHeight));
    }
    context.restore();
  }
  const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
  canvas.toBlob((blob) => { if (blob) downloadBlob(blob, `${board.name}.${format}`); }, mime, 0.92);
}

type CropRect = { x: number; y: number; width: number; height: number };

function ModeOverlay({ mode, board, cropRatio, onCropRatioChange, onApplyCrop, onApplyMask, onCancel }: {
  mode: 'crop' | 'mask'; board: DesignBoard; cropRatio: number | null;
  onCropRatioChange: (ratio: number | null) => void;
  onApplyCrop: (rect: CropRect) => void; onApplyMask: (maskDataUrl?: string) => void; onCancel: () => void;
}) {
  const cropOptions = [{ id: 'free', label: '自由', value: null as number | null }, { id: '1:1', label: '1:1', value: 1 }, { id: '3:4', label: '3:4', value: 3 / 4 }, { id: '9:16', label: '9:16', value: 9 / 16 }, { id: '16:9', label: '16:9', value: 16 / 9 }];
  const [cropId, setCropId] = useState('free');
  const [rect, setRect] = useState({ x: 0.12, y: 0.12, w: 0.76, h: 0.76 });
  const dragRef = useRef<{ kind: 'move' | 'se'; startX: number; startY: number; origin: { x: number; y: number; w: number; h: number } } | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
  const applyCropRatio = (option: { id: string; value: number | null }) => {
    setCropId(option.id);
    onCropRatioChange(option.value);
    if (!option.value) return;
    const boardRatio = board.width / Math.max(board.height, 1);
    let w = 0.78;
    let h = (0.78 * boardRatio) / option.value;
    if (h > 0.86) { h = 0.86; w = (0.86 * option.value) / boardRatio; }
    setRect({ x: (1 - w) / 2, y: (1 - h) / 2, w, h });
  };
  const startDrag = (kind: 'move' | 'se', event: React.PointerEvent<HTMLElement>) => {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { kind, startX: event.clientX, startY: event.clientY, origin: rect };
  };
  const moveDrag = (event: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    const bounds = overlayRef.current?.getBoundingClientRect();
    if (!drag || !bounds || !bounds.width || !bounds.height) return;
    const dx = (event.clientX - drag.startX) / bounds.width;
    const dy = (event.clientY - drag.startY) / bounds.height;
    if (drag.kind === 'move') setRect({ ...drag.origin, x: clamp(drag.origin.x + dx, 0, 1 - drag.origin.w), y: clamp(drag.origin.y + dy, 0, 1 - drag.origin.h) });
    else setRect({ ...drag.origin, w: clamp(drag.origin.w + dx, 0.05, 1 - drag.origin.x), h: clamp(drag.origin.h + dy, 0.05, 1 - drag.origin.y) });
  };
  const endDrag = () => { dragRef.current = null; };
  const maskCanvasRef = useRef<HTMLCanvasElement>(null);
  const paintingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const [brushSize, setBrushSize] = useState(36);
  const [hasMask, setHasMask] = useState(false);
  const getCanvasPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = maskCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) / rect.width) * canvas.width, y: ((event.clientY - rect.top) / rect.height) * canvas.height };
  };
  const paintMask = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = maskCanvasRef.current;
    const point = getCanvasPoint(event);
    if (!canvas || !point || !paintingRef.current) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.strokeStyle = '#ffffff';
    context.lineWidth = brushSize;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    const previous = lastPointRef.current ?? point;
    context.beginPath();
    context.moveTo(previous.x, previous.y);
    context.lineTo(point.x, point.y);
    context.stroke();
    lastPointRef.current = point;
    setHasMask(true);
  };
  const clearMask = () => {
    const canvas = maskCanvasRef.current;
    const context = canvas?.getContext('2d');
    if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height);
    setHasMask(false);
  };
  if (mode === 'crop') return <div ref={overlayRef} className="designStudio_cropStageOverlay" role="dialog" aria-label="裁剪模式" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerLeave={endDrag}>
    <div className="designStudio_cropBox" style={{ left: `${rect.x * 100}%`, top: `${rect.y * 100}%`, width: `${rect.w * 100}%`, height: `${rect.h * 100}%` }} onPointerDown={(event) => startDrag('move', event)}>
      <span className="designStudio_cropGridRuleH1" /><span className="designStudio_cropGridRuleH2" /><span className="designStudio_cropGridRuleV1" /><span className="designStudio_cropGridRuleV2" />
      <span className="designStudio_cropCornerSe" onPointerDown={(event) => startDrag('se', event)} />
    </div>
    <div className="designStudio_cropFloatingBar">{cropOptions.map((option) => <button type="button" key={option.id} className={`designStudio_cropRatioChip ${cropId === option.id ? 'designStudio_cropRatioChipActive' : ''}`} onClick={() => applyCropRatio(option)}>{option.label}</button>)}<button type="button" className="designStudio_cropConfirmBtn" onClick={() => onApplyCrop({ x: Math.round(rect.x * board.width), y: Math.round(rect.y * board.height), width: Math.round(rect.w * board.width), height: Math.round(rect.h * board.height) })}><Check size={13} /><span>确认裁剪</span></button><button type="button" className="designStudio_cropCancelBtn" aria-label="取消裁剪" onClick={onCancel}><X size={13} /></button></div>
  </div>;
  return <div className="designStudio_maskOverlayWrap" role="dialog" aria-label="遮罩模式" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()}>
    <canvas ref={maskCanvasRef} className="designStudio_maskCanvas" width={board.width} height={board.height} aria-label="遮罩涂抹画布" onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); paintingRef.current = true; lastPointRef.current = getCanvasPoint(event); paintMask(event); }} onPointerMove={paintMask} onPointerUp={() => { paintingRef.current = false; lastPointRef.current = null; }} onPointerLeave={() => { paintingRef.current = false; lastPointRef.current = null; }} />
    <div className="designStudio_maskFloatingBar"><span className="designStudio_maskBarLabel">涂抹要 AI 修改的区域</span><input className="designStudio_maskBrushRange" type="range" min="10" max="80" value={brushSize} title={`画笔大小 ${brushSize}px`} aria-label="画笔大小" onChange={(event) => setBrushSize(Number(event.target.value))} /><button type="button" className="designStudio_cropRatioChip" onClick={clearMask}>清空</button><button type="button" className="designStudio_cropConfirmBtn" disabled={!hasMask} onClick={() => onApplyMask(maskCanvasRef.current?.toDataURL('image/png'))}><Sparkles size={13} /><span>生成效果</span></button><button type="button" className="designStudio_cropCancelBtn" aria-label="取消遮罩" onClick={onCancel}><X size={13} /></button></div>
  </div>;
}

function Artboard({ board, zoom, selectedId, onSelect, onPointerDown, onTransform, onDuplicate, onToggleVisible, children }: {
  board: DesignBoard; zoom: number; selectedId: string | null;
  onSelect: (id: string | null) => void; onPointerDown: (event: React.PointerEvent, element: DesignElement) => void;
  onTransform: (event: React.PointerEvent, element: DesignElement, operation: 'resize' | 'rotate', handle?: 'nw' | 'ne' | 'sw' | 'se') => void;
  onDuplicate: (id: string) => void; onToggleVisible: (id: string) => void; children?: React.ReactNode;
}) {
  const sortedElements = [...board.elements].sort((a, b) => a.zIndex - b.zIndex);
  return <div className="designStudio_stageScrollCanvas"><div className="designStudio_artboardFrame" style={{ width: board.width * zoom, height: board.height * zoom }} onPointerDown={() => onSelect(null)}><div className="designStudio_artboardChecker" />{board.backgroundColor ? <div className="designStudio_artboardFillLayer" style={{ backgroundColor: board.backgroundColor, opacity: (board.backgroundColorOpacity ?? 100) / 100 }} /> : null}{board.backgroundImage ? <img className="designStudio_artboardBgImageLayer" src={board.backgroundImage} alt="" draggable={false} style={{ opacity: (board.backgroundImageOpacity ?? board.backgroundOpacity) / 100, transform: `scaleX(${board.backgroundFlipX ? -1 : 1})` }} /> : null}<div className="designStudio_artboardLogicalPlane" style={{ width: board.width, height: board.height, transform: `scale(${zoom})` }}>
    {sortedElements.map((element) => element.id === 'hero' ? null : <StageElement key={element.id} element={element} selected={element.id === selectedId} zoom={zoom} onSelect={() => onSelect(element.id)} onPointerDown={(event) => onPointerDown(event, element)} onTransform={(event, operation, handle) => onTransform(event, element, operation, handle)} onDuplicate={() => onDuplicate(element.id)} onToggleVisible={() => onToggleVisible(element.id)} />)}
  </div>{children}</div></div>;
}

export function DesignPage() {
  const editor = useDesignEditor();
  const { state, board, selectedElement } = editor;
  const [query, setQuery] = useState('');
  const [ratio, setRatio] = useState<TemplateRatio>('all');
  const [drawerCollapsed, setDrawerCollapsed] = useState(false);
  const [projectName, setProjectName] = useState('12.10 世界人权日 · 商业海报');
  const [notice, setNotice] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<DesignDraft[]>([]);
  const [cropRatio, setCropRatio] = useState<number | null>(null);
  const selectedTemplate = TEMPLATES.find((template) => template.id === board.templateId) ?? TEMPLATES[0];

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); event.shiftKey ? editor.redo() : editor.undo(); }
      if (event.key === 'Escape') { editor.togglePopover(null); setCropRatio(null); editor.setMode('select'); }
      if (event.key === 'Delete' && selectedElement && !selectedElement.locked) editor.deleteElement(selectedElement.id);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editor, selectedElement]);

  const togglePopover = useCallback((name: NonNullable<typeof state.openPopover>) => editor.togglePopover(name), [editor]);
  const activeTemplateId = selectedTemplate.id;
  const handleTemplateSelect = useCallback((template: typeof selectedTemplate) => editor.selectTemplate(template), [editor]);
  const handleExport = useCallback((format: 'png' | 'jpg' | 'svg') => { void exportBoard(board, format); editor.togglePopover(null); }, [board, editor]);
  const handleAction = useCallback((action: string) => {
    if (action === '添加文字' || action === '添加标题' || action === '添加副标题' || action === '添加正文' || action === '文字模板') {
      editor.addElement('text', { text: action === '添加标题' ? '新标题' : action === '添加副标题' ? '新副标题' : '双击编辑文字', name: action });
      return;
    }
    if (action === '添加形状') { editor.addElement('shape'); return; }
    if (action === '添加画板') { editor.addBoard(); return; }
    if (action === '裁剪') { editor.setMode('crop'); return; }
    if (action === '遮罩') { editor.setMode('mask'); return; }
    setNotice(`${action}当前没有可用的后端能力线路。`);
    window.setTimeout(() => setNotice(null), 3000);
  }, [editor]);
  const handleUploadImage = useCallback((file: File) => {
    const src = URL.createObjectURL(file);
    editor.addElement('image', { name: file.name, src, width: 420, height: 320, x: (board.width - 420) / 2, y: (board.height - 320) / 2 });
    setNotice(`已添加图片：${file.name}`);
    window.setTimeout(() => setNotice(null), 2200);
  }, [board.height, board.width, editor]);
  const handleAddShape = useCallback((preset: { label: string; shapeKind: 'rect' | 'circle'; fill: string; stroke?: string; strokeWidth?: number; borderRadius: number; width: number; height: number }) => {
    editor.addElement('shape', { name: preset.label, shapeKind: preset.shapeKind, fill: preset.fill, color: preset.fill, stroke: preset.stroke, strokeWidth: preset.strokeWidth, borderRadius: preset.borderRadius, width: preset.width, height: preset.height });
    setNotice(`已添加素材：${preset.label}`);
    window.setTimeout(() => setNotice(null), 1800);
  }, [editor]);
  const handleApplyBackground = useCallback((preset: { color: string; imageUrl: string }) => {
    editor.patchBoard({ backgroundColor: preset.color, backgroundImage: preset.imageUrl, backgroundImageOpacity: 100, backgroundFlipX: false });
    setNotice('已应用背景预设。');
    window.setTimeout(() => setNotice(null), 1800);
  }, [editor]);
  const handleUploadBackground = useCallback((file: File) => {
    editor.patchBoard({ backgroundImage: URL.createObjectURL(file), backgroundImageOpacity: 100, backgroundFlipX: false });
  }, [editor]);
  const handleAddTemplateImage = useCallback((template: typeof selectedTemplate) => {
    if (!template.image) return;
    editor.addElement('image', { name: `${template.title} 图片`, src: template.image, width: 420, height: 320, x: (board.width - 420) / 2, y: (board.height - 320) / 2 });
    setNotice(`已添加图片素材：${template.title}`);
    window.setTimeout(() => setNotice(null), 1800);
  }, [board.height, board.width, editor]);
  const handleSaveDraft = useCallback(() => {
    const draft: DesignDraft = { id: `draft-${Date.now()}`, title: projectName || board.name, width: board.width, height: board.height, updatedAt: Date.now(), board: structuredClone(board) };
    setDrafts((current) => [draft, ...current.filter((item) => item.title !== draft.title)].slice(0, 12));
    setNotice('已保存到当前标签页草稿箱。');
    window.setTimeout(() => setNotice(null), 1800);
  }, [board, projectName]);
  const handleSelectDraft = useCallback((draft: DesignDraft) => {
    editor.restoreBoard(draft.board);
    setProjectName(draft.title);
    setNotice(`已恢复草稿：${draft.title}`);
    window.setTimeout(() => setNotice(null), 1800);
  }, [editor]);
  const handleDeleteDraft = useCallback((id: string) => {
    setDrafts((current) => current.filter((draft) => draft.id !== id));
  }, []);
  const handleTransform = useCallback((event: React.PointerEvent, element: DesignElement, operation: 'resize' | 'rotate', handle?: 'nw' | 'ne' | 'sw' | 'se') => editor.startTransform(event, element, operation, handle), [editor]);
  const handleUnavailable = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 3000);
  }, []);
  const handleMode = useCallback((mode: 'crop' | 'mask') => {
    if (mode === 'crop' && selectedElement?.kind === 'image') {
      setCropRatio(selectedElement.crop?.aspectRatio ?? selectedElement.width / Math.max(selectedElement.height, 1));
    }
    editor.setMode(mode);
  }, [editor, selectedElement]);
  const handleCancelMode = useCallback(() => {
    setCropRatio(null);
    editor.setMode('select');
  }, [editor]);
  const handleApplyCrop = useCallback((rect: CropRect) => {
    if (selectedElement?.kind !== 'image') {
      handleUnavailable('请先选中一个图片图层，再拖动裁剪框确认裁剪。');
      return;
    }
    const left = Math.max(rect.x, selectedElement.x);
    const top = Math.max(rect.y, selectedElement.y);
    const right = Math.min(rect.x + rect.width, selectedElement.x + selectedElement.width);
    const bottom = Math.min(rect.y + rect.height, selectedElement.y + selectedElement.height);
    if (right - left < 8 || bottom - top < 8) {
      handleUnavailable('裁剪框需要与选中的图片图层有足够的重叠区域。');
      return;
    }
    editor.patchElement(selectedElement.id, {
      x: left,
      y: top,
      width: right - left,
      height: bottom - top,
      crop: { x: left - selectedElement.x, y: top - selectedElement.y, width: selectedElement.width, height: selectedElement.height, aspectRatio: cropRatio },
    });
    setNotice('裁剪已应用。');
    window.setTimeout(() => setNotice(null), 1800);
    setCropRatio(null);
    editor.setMode('select');
  }, [cropRatio, editor, handleUnavailable, selectedElement]);

  const activeBoardIndex = state.boards.findIndex((item) => item.id === state.activeBoardId) + 1;
  const popoverFor = (name: NonNullable<DesignEditorState['openPopover']>) => (
    <Popover name={name} state={state} boards={state.boards} onClose={() => editor.togglePopover(null)} onSetZoom={editor.setZoom} onSetBoard={editor.setActiveBoard} onAddBoard={editor.addBoard} onDuplicateBoard={editor.duplicateBoard} onDeleteBoard={editor.deleteBoard} onExport={handleExport} onUnavailable={handleUnavailable} />
  );

  return <div className={`designStudio_page ${state.theme === 'dark' ? 'designStudio_pageDark' : ''}`}>
    <header className="designStudio_topbar"><div className="designStudio_topbarLeft"><a className="designStudio_backHomeBtn" href="/workbench"><ArrowLeft size={16} />工作台</a><span className="designStudio_topbarDivider" /><input className="designStudio_projectTitleInput" aria-label="设计作品名称" value={projectName} onChange={(event) => setProjectName(event.target.value)} /><span className="designStudio_autosaveBadge">仅保存在本标签页</span></div><div className="designStudio_topbarCenter"><div className="designStudio_undoRedoCapsule"><button type="button" aria-label="撤销" disabled={!editor.canUndo} onClick={editor.undo}><Undo2 size={16} /></button><button type="button" aria-label="重做" disabled={!editor.canRedo} onClick={editor.redo}><Redo2 size={16} /></button></div><span className="designStudio_topSizeBadge">{board.width} × {board.height} px</span></div><div className="designStudio_topbarRight"><button className="designStudio_themeToggleBtn" type="button" onClick={editor.setTheme}><SunMedium size={15} />{state.theme === 'dark' ? '浅色' : '深色'}</button><button className="designStudio_secondaryTopBtn" type="button" onClick={() => togglePopover('more')}><Sparkles size={15} />AI 图文分层</button><div className="designStudio_exportAnchor"><button className="designStudio_primaryExportBtn" type="button" onClick={() => togglePopover('export')}><Download size={15} />导出下载</button>{state.openPopover === 'export' ? <Popover name="export" state={state} boards={state.boards} onClose={() => editor.togglePopover(null)} onSetZoom={editor.setZoom} onSetBoard={editor.setActiveBoard} onAddBoard={editor.addBoard} onDuplicateBoard={editor.duplicateBoard} onDeleteBoard={editor.deleteBoard} onExport={handleExport} onUnavailable={handleUnavailable} /> : null}</div></div></header>
    <main className="designStudio_main"><ResourceDrawer state={state} collapsed={drawerCollapsed} selectedTemplateId={activeTemplateId} query={query} ratio={ratio} drafts={drafts} onToolChange={editor.setTool} onCollapse={() => setDrawerCollapsed((value) => !value)} onQueryChange={setQuery} onRatioChange={setRatio} onTemplateSelect={handleTemplateSelect} onAction={handleAction} onUploadImage={handleUploadImage} onUploadBackground={handleUploadBackground} onAddShape={handleAddShape} onApplyBackground={handleApplyBackground} onAddTemplateImage={handleAddTemplateImage} onSaveDraft={handleSaveDraft} onSelectDraft={handleSelectDraft} onDeleteDraft={handleDeleteDraft} />
      <section className="designStudio_stageViewport" aria-label="平面设计操作区"><Artboard board={board} zoom={state.zoom} selectedId={state.selectedElementId} onSelect={editor.selectElement} onPointerDown={editor.startTransform} onTransform={handleTransform} onDuplicate={editor.duplicateElement} onToggleVisible={(id) => selectedElement?.id === id && editor.patchElement(id, { visible: !selectedElement.visible })}>{state.mode === 'crop' || state.mode === 'mask' ? <ModeOverlay mode={state.mode} board={board} cropRatio={cropRatio} onCropRatioChange={setCropRatio} onApplyCrop={handleApplyCrop} onApplyMask={(maskDataUrl) => { if (selectedElement?.kind === 'image' && maskDataUrl) editor.patchElement(selectedElement.id, { maskDataUrl }); editor.setMode('select'); handleUnavailable('遮罩已保存；当前没有可用的 AI 后端能力线路，未生成替换结果。'); }} onCancel={handleCancelMode} /> : null}</Artboard><div className="designStudio_guides"><span className="designStudio_guideHorizontal" /><span className="designStudio_guideVertical" /></div><div className="designStudio_stageBottomBar"><div className="designStudio_stageBottomGroup"><div className="designStudio_bottomCapsuleGroup"><div className="designStudio_popoverAnchor"><button type="button" className={`designStudio_capsuleSegmentBtn ${state.openPopover === 'layers' ? 'designStudio_capsuleSegmentBtnActive' : ''}`} title={`图层面板 (${board.elements.length})`} onClick={() => togglePopover('layers')}><Layers3 size={15} /></button>{state.openPopover === 'layers' ? popoverFor('layers') : null}</div><button type="button" className={`designStudio_capsuleSegmentBtn ${state.openPopover === 'boards' ? 'designStudio_capsuleSegmentBtnActive' : ''}`} title="多画板网格总览" onClick={() => togglePopover('boards')}><Grid3X3 size={15} /></button><div className="designStudio_popoverAnchor"><button type="button" className={`designStudio_capsuleTextBtn ${state.openPopover === 'boards' ? 'designStudio_capsuleSegmentBtnActive' : ''}`} onClick={() => togglePopover('boards')}><span>画板 {activeBoardIndex}/{state.boards.length}</span><ChevronDown size={13} /></button>{state.openPopover === 'boards' ? popoverFor('boards') : null}</div><span className="designStudio_capsuleDivider" /><button type="button" className={`designStudio_capsuleSegmentBtn ${state.openPopover === 'more' ? 'designStudio_capsuleSegmentBtnActive' : ''}`} title="智能居中对齐辅助线" onClick={() => togglePopover('more')}><AlignCenter size={14} /></button></div><button type="button" className="designStudio_watermarkFreePill" title="当前版本无官方水印，点击立即导出高清 PNG" onClick={() => handleExport('png')}><Download size={13} /><span>无水印高清导出</span></button></div><div className="designStudio_stageBottomGroup"><div className="designStudio_bottomCapsuleGroup"><div className="designStudio_popoverAnchor"><button type="button" className={`designStudio_capsuleTextBtn ${state.openPopover === 'zoom' ? 'designStudio_capsuleSegmentBtnActive' : ''}`} onClick={() => togglePopover('zoom')}><span>{Math.round(state.zoom * 100)}%</span><ChevronDown size={13} /></button>{state.openPopover === 'zoom' ? popoverFor('zoom') : null}</div><span className="designStudio_capsuleDivider" /><div className="designStudio_popoverAnchor"><button type="button" className={`designStudio_capsuleSegmentBtn ${state.openPopover === 'help' ? 'designStudio_capsuleSegmentBtnActive' : ''}`} title="快捷键与操作指南" onClick={() => togglePopover('help')}><CircleHelp size={15} /></button>{state.openPopover === 'help' ? popoverFor('help') : null}</div></div></div></div></section>
      <Inspector board={board} selectedElement={selectedElement} onChangeElement={(patch) => selectedElement && editor.patchElement(selectedElement.id, patch)} onChangeBoard={editor.patchBoard} onDeleteElement={() => selectedElement && editor.deleteElement(selectedElement.id)} onDuplicateElement={() => selectedElement && editor.duplicateElement(selectedElement.id)} onSelectElement={editor.selectElement} onMode={handleMode} onUnavailable={handleUnavailable} />
    </main>{notice ? <div className="designStudio_notice" role="alert">{notice}</div> : null}<div className="designStudio_promoBar" role="status"><span>限时优惠</span><strong>专属优惠限时开放</strong><span>Seedance 2.5 已上线，现在升级可享受活动权益。</span><a href="/pricing">立即查看</a></div></div>;
}
