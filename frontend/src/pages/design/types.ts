export type DesignLayerType = 'text' | 'image' | 'shape';

export interface DesignAdjustments {
  brightness: number;
  contrast: number;
  saturate: number;
  hueRotate: number;
  sepia: number;
  blur: number;
}

export interface DesignLayer {
  id: string;
  type: DesignLayerType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
  flipX: boolean;
  flipY: boolean;
  borderRadius: number;
  filterPreset: string;
  adjustments: DesignAdjustments;
  shadow: string;
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  fontStyle: string;
  textDecoration: string;
  color: string;
  backgroundColor: string;
  paddingX: number;
  paddingY: number;
  textAlign: string;
  writingMode: string;
  letterSpacing: number;
  lineHeight: number;
  src: string;
  objectFit: string;
  shapeKind: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
}

export type LayerPatch = Partial<DesignLayer>;

export interface BackgroundCrop {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DesignBoard {
  id: string;
  templateId: string;
  seriesId: string;
  name: string;
  width: number;
  height: number;
  backgroundColor: string;
  backgroundColorOpacity: number;
  backgroundImage: string;
  backgroundImageOpacity: number;
  backgroundFlipX: boolean;
  backgroundFlipY: boolean;
  backgroundCrop: BackgroundCrop | null;
  filterPreset: string;
  adjustments: DesignAdjustments;
  layers: DesignLayer[];
}

export interface DesignTemplate {
  id: string;
  seriesId: string;
  title: string;
  category: string;
  extraCategories?: string[];
  badge?: string;
  keywords?: string;
  width: number;
  height: number;
  backgroundColor: string;
  backgroundColorOpacity?: number;
  backgroundImage: string;
  backgroundImageOpacity?: number;
  layers: DesignLayer[];
}

export interface FontOption {
  id: string;
  label: string;
  value: string;
}

export interface SizePreset {
  id: string;
  label: string;
  width: number;
  height: number;
  category: string;
}

export interface FilterPreset {
  id: string;
  label: string;
  previewBg: string;
  adjustments: DesignAdjustments;
}

export interface TextPreset {
  id: string;
  label: string;
  preview: string;
  patch: LayerPatch;
}

export interface VectorAsset {
  id: string;
  label: string;
  category: string;
  width: number;
  height: number;
  svg: string;
}

export interface BackgroundPreset {
  id: string;
  label: string;
  color: string;
  imageUrl: string;
}

export interface ShapePreset {
  id: string;
  label: string;
  shapeKind: 'rect' | 'circle';
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  borderRadius: number;
  width: number;
  height: number;
}

export interface SavedDraft {
  id: string;
  title: string;
  width: number;
  height: number;
  updatedAt: number;
  artboards: DesignBoard[];
}

export interface CropState {
  active: boolean;
}

export interface MaskMode {
  active: boolean;
  action: 'ai_erase' | 'ai_edit';
  prompt: string;
}

export interface OcrItem {
  text: string;
  translatedText?: string;
  [key: string]: unknown;
}

export interface LayeringResult {
  layers: Array<{ label?: string; url: string }>;
  zipUrl?: string;
  psdUrl?: string;
  width?: number;
  height?: number;
}

export interface VectorResult {
  dataUrl: string;
  width: number;
  height: number;
  colorLevels?: number;
  colorCount?: number;
}

export interface ToastState {
  message: string;
  needsLogin?: boolean;
  needsCredits?: boolean;
}

export interface AiTaskResult {
  status: 'idle' | 'loading' | 'success' | 'error';
  url?: string;
  assetId?: string;
  width?: number;
  height?: number;
  errorCode?: number;
  errorMessage?: string;
}

export type TransformKind = 'move' | 'resize' | 'rotate' | 'crop-move' | 'crop-se';

export interface TransformSession {
  kind: TransformKind;
  dir: string;
  didMove: boolean;
  layerId: string;
  layerType: DesignLayerType;
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
  origFontSize: number;
  centerX: number;
  centerY: number;
  origCrop?: BackgroundCrop;
}

export interface SnapGuides {
  v: number | null;
  h: number | null;
}
