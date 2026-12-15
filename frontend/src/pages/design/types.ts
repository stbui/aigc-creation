import type { DesignTemplate } from './constants';

export type DesignElementKind = 'text' | 'image' | 'shape';

export type DesignTemplateLayer = {
  id: string;
  type: 'text' | 'shape' | 'image';
  name?: string;
  text?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize?: number;
  fontWeight?: number;
  color?: string;
  backgroundColor?: string;
  borderRadius?: number;
  paddingX?: number;
  paddingY?: number;
  textAlign?: 'left' | 'center' | 'right';
  fontFamily?: string;
  letterSpacing?: number;
  lineHeight?: number;
  writingMode?: 'horizontal-tb' | 'vertical-rl';
  shapeKind?: 'rect' | 'circle' | 'line';
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
};

export type DesignElement = {
  id: string;
  kind: DesignElementKind;
  name: string;
  text?: string;
  src?: string;
  crop?: { x: number; y: number; width: number; height: number; aspectRatio: number | null };
  maskDataUrl?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
  zIndex: number;
  color?: string;
  backgroundColor?: string;
  borderRadius?: number;
  paddingX?: number;
  paddingY?: number;
  fontSize?: number;
  fontWeight?: number;
  fontFamily?: string;
  letterSpacing?: number;
  lineHeight?: number;
  writingMode?: 'horizontal-tb' | 'vertical-rl';
  align?: 'left' | 'center' | 'right';
  shapeKind?: 'rect' | 'circle' | 'line';
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
};

export type DesignBoard = {
  id: string;
  name: string;
  width: number;
  height: number;
  templateId: string;
  backgroundColor: string;
  backgroundOpacity: number;
  backgroundColorOpacity?: number;
  backgroundImage?: string;
  backgroundImageOpacity?: number;
  backgroundFlipX?: boolean;
  elements: DesignElement[];
};

export type DesignDraft = {
  id: string;
  title: string;
  width: number;
  height: number;
  updatedAt: number;
  board: DesignBoard;
};

export type DesignEditorState = {
  boards: DesignBoard[];
  activeBoardId: string;
  selectedElementId: string | null;
  theme: 'light' | 'dark';
  zoom: number;
  activeTool: string;
  openPopover: 'layers' | 'boards' | 'zoom' | 'help' | 'more' | 'export' | null;
  mode: 'select' | 'crop' | 'mask' | 'text';
  history: DesignBoard[][];
  future: DesignBoard[][];
};

export type DesignTemplateWithElements = DesignTemplate & {
  width: number;
  height: number;
  elements: DesignElement[];
};

export type DragSession = {
  elementId: string;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  originWidth: number;
  originHeight: number;
  originRotation: number;
  operation: 'move' | 'resize' | 'rotate';
  handle?: 'nw' | 'ne' | 'sw' | 'se';
  beforeBoards: DesignBoard[];
};
