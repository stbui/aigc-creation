import { DEFAULT_ADJUSTMENTS, FILTER_PRESETS, FONT_OPTIONS, TEMPLATES } from './data';
import type {
  BackgroundCrop,
  DesignAdjustments,
  DesignBoard,
  DesignLayer,
  DesignLayerType,
  DesignTemplate,
  LayerPatch,
  ShapePreset,
} from './types';

export function uid(prefix = 'layer'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function finite(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function normalizeLayer(input: LayerPatch = {}, index = 0): DesignLayer {
  const type = (input.type || 'text') as DesignLayerType;
  const width = Math.max(24, Number(input.width) || (type === 'text' ? 560 : 320));
  const height = Math.max(
    type === 'shape' ? 2 : 20,
    Number(input.height) || (type === 'text' ? 96 : 320),
  );
  return {
    id: input.id || uid(type),
    type,
    name:
      input.name || (type === 'text' ? '文字图层' : type === 'image' ? '图片图层' : '图形图层'),
    x: Number.isFinite(Number(input.x)) ? Number(input.x) : 120,
    y: Number.isFinite(Number(input.y)) ? Number(input.y) : 160 + 40 * index,
    width,
    height,
    rotation: Number(input.rotation) || 0,
    opacity: Number.isFinite(Number(input.opacity)) ? Number(input.opacity) : 1,
    visible: input.visible !== false,
    locked: !!input.locked,
    flipX: !!input.flipX,
    flipY: !!input.flipY,
    borderRadius: Number(input.borderRadius) || 0,
    filterPreset: input.filterPreset || 'original',
    adjustments: { ...DEFAULT_ADJUSTMENTS, ...(input.adjustments || {}) },
    shadow: input.shadow || '',
    text: input.text ?? '双击编辑文字',
    fontFamily: input.fontFamily || FONT_OPTIONS[0].value,
    fontSize: Number(input.fontSize) || 48,
    fontWeight: Number(input.fontWeight) || 600,
    fontStyle: input.fontStyle || 'normal',
    textDecoration: input.textDecoration || 'none',
    color: input.color || '#18181b',
    backgroundColor: input.backgroundColor || 'transparent',
    paddingX: Number(input.paddingX) || 0,
    paddingY: Number(input.paddingY) || 0,
    textAlign: input.textAlign || 'center',
    writingMode: input.writingMode || 'horizontal-tb',
    letterSpacing: Number(input.letterSpacing) || 0,
    lineHeight: Number(input.lineHeight) || 1.25,
    src: input.src || '',
    objectFit: input.objectFit || 'contain',
    shapeKind: input.shapeKind || 'rect',
    fill: input.fill || '#e4e4e7',
    stroke: input.stroke || '',
    strokeWidth: Number(input.strokeWidth) || 0,
  };
}

export function boardFromTemplate(input?: DesignTemplate | null): DesignBoard {
  const template = input || TEMPLATES[0];
  return {
    id: uid('board'),
    templateId: template.id,
    seriesId: template.seriesId || 'human-rights',
    name: template.title || '画板 1',
    width: Number(template.width) || 1242,
    height: Number(template.height) || 2208,
    backgroundColor: template.backgroundColor || '#ffffff',
    backgroundColorOpacity: Number.isFinite(Number(template.backgroundColorOpacity))
      ? Number(template.backgroundColorOpacity)
      : template.backgroundImage ? 0 : 100,
    backgroundImage: template.backgroundImage || '',
    backgroundImageOpacity: Number.isFinite(Number(template.backgroundImageOpacity))
      ? Number(template.backgroundImageOpacity)
      : 100,
    backgroundFlipX: false,
    backgroundFlipY: false,
    backgroundCrop: null,
    filterPreset: 'original',
    adjustments: { ...DEFAULT_ADJUSTMENTS },
    layers: (template.layers || []).map((layer, index) =>
      normalizeLayer({ ...layer, id: uid(layer.type || 'layer') }, index),
    ),
  };
}

export function blankBoard(width = 1242, height = 2208, name = '新画板'): DesignBoard {
  const w = Math.max(100, Math.round(Number(width) || 1242));
  const h = Math.max(100, Math.round(Number(height) || 2208));
  return {
    id: uid('board'),
    templateId: '',
    seriesId: 'human-rights',
    name,
    width: w,
    height: h,
    backgroundColor: '#ffffff',
    backgroundColorOpacity: 100,
    backgroundImage: '',
    backgroundImageOpacity: 100,
    backgroundFlipX: false,
    backgroundFlipY: false,
    backgroundCrop: null,
    filterPreset: 'original',
    adjustments: { ...DEFAULT_ADJUSTMENTS },
    layers: [
      normalizeLayer(
        {
          type: 'text',
          name: '标题文案',
          text: '双击编辑海报标题',
          // 标题按传入尺寸排版，不跟随画板的最小尺寸修正。
          x: Math.round(0.1 * width),
          y: Math.round(0.2 * height),
          width: Math.round(0.8 * width),
          height: 120,
          fontSize: Math.max(36, Math.round(0.065 * width)),
          fontWeight: 700,
          color: '#18181b',
          textAlign: 'center',
        },
        0,
      ),
    ],
  };
}

export function layerFromShape(preset: ShapePreset, boardWidth: number, boardHeight: number) {
  return normalizeLayer({
    type: 'shape',
    name: preset.label,
    shapeKind: preset.shapeKind,
    fill: preset.fill,
    stroke: preset.stroke || '',
    strokeWidth: preset.strokeWidth || 0,
    borderRadius: preset.borderRadius || 0,
    width: preset.width,
    height: preset.height,
    x: Math.round((boardWidth - preset.width) / 2),
    y: Math.round((boardHeight - preset.height) / 2),
  });
}

export function filterCss(
  adjustments: Partial<DesignAdjustments> | undefined,
  filterPreset = 'original',
): string {
  const found = FILTER_PRESETS.find((item) => item.id === filterPreset)?.adjustments;
  const n = { ...DEFAULT_ADJUSTMENTS, ...(found || {}), ...(adjustments || {}) };
  const parts: string[] = [];
  if (Number(n.brightness) !== 100) parts.push(`brightness(${n.brightness}%)`);
  if (Number(n.contrast) !== 100) parts.push(`contrast(${n.contrast}%)`);
  if (Number(n.saturate) !== 100) parts.push(`saturate(${n.saturate}%)`);
  if (Number(n.hueRotate) !== 0) parts.push(`hue-rotate(${n.hueRotate}deg)`);
  if (Number(n.sepia) !== 0) parts.push(`sepia(${n.sepia}%)`);
  if (Number(n.blur) > 0) parts.push(`blur(${n.blur}px)`);
  return parts.length ? parts.join(' ') : 'none';
}

export function templateCategories(template: DesignTemplate): string[] {
  return [template.category, ...(Array.isArray(template.extraCategories) ? template.extraCategories : [])].filter(
    Boolean,
  );
}

export function templateMatchesRatio(template: DesignTemplate, ratioId: string): boolean {
  if (!ratioId || ratioId === 'all') return true;
  const match = RATIO_MATCHERS[ratioId];
  if (!match) return true;
  const w = Number(template.width) || 1242;
  const h = Number(template.height) || 2208;
  return match(w, h);
}

const RATIO_MATCHERS: Record<string, (w: number, h: number) => boolean> = {
  '9:16': (w, h) => w < h && h / w >= 1.5,
  '3:4': (w, h) => w < h && h / w < 1.5,
  '1:1': (w, h) => Math.abs(w - h) <= 4,
  wechat: (w, h) => w > h && w / h >= 2,
  '16:9': (w, h) => w > h && w / h < 2,
};

export function compactDimensions(template: DesignTemplate): { width: number; height: number } {
  const ratio = (Number(template.width) || 1242) / Math.max(1, Number(template.height) || 2208);
  if (ratio >= 2) return { width: 118, height: Math.max(48, Math.round(118 / ratio)) };
  if (ratio > 1.12) return { width: 108, height: Math.max(54, Math.round(108 / ratio)) };
  if (ratio >= 0.88) return { width: 82, height: 82 };
  if (ratio >= 0.68) return { width: 72, height: 96 };
  return { width: 58, height: 103 };
}

export function templateDimensions(template: DesignTemplate): string {
  const w = Number(template.width) || 1242;
  const h = Number(template.height) || 2208;
  return `${w}×${h}`;
}

export function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(String(svg || '').trim())}`;
}

export function findTemplateById(id: string): DesignTemplate | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

export function cropRectForRatio(boardWidth: number, boardHeight: number, ratio: number | null) {
  if (!ratio) return { x: 0.08, y: 0.08, w: 0.84, h: 0.84 };
  const boardRatio = boardWidth / boardHeight;
  let w = 0.78;
  let h = (0.78 * boardRatio) / ratio;
  if (h > 0.86) {
    h = 0.86;
    w = (h * ratio) / boardRatio;
  }
  w = Math.min(1, w);
  h = Math.min(1, h);
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}

export function chooseFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function imageSize(src: string) {
  return new Promise<{ width: number; height: number }>((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || 800, height: img.naturalHeight || 800 });
    img.onerror = () => resolve({ width: 800, height: 800 });
    img.src = src;
  });
}

export function cloneBoard(board: DesignBoard): DesignBoard {
  return {
    ...board,
    id: uid('board'),
    name: `${board.name} 副本`,
    layers: (board.layers || []).map((layer) => ({ ...layer, id: uid(layer.type) })),
  };
}

export function cropToString(crop: BackgroundCrop): BackgroundCrop {
  return { x: crop.x, y: crop.y, w: crop.w, h: crop.h };
}
