import type { DesignBoard, DesignLayer } from './types';
import { filterCss } from './utils';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function parseColorAlpha(color: string, opacityPercent: number) {
  if (!color) return `rgba(0,0,0,${opacityPercent / 100})`;
  if (color.startsWith('#')) {
    const hex = color.slice(1);
    const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    return `rgba(${r || 0},${g || 0},${b || 0},${opacityPercent / 100})`;
  }
  return color;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const image = new Image();
    if (/^https?:\/\//i.test(src) && !src.startsWith(window.location.origin)) {
      image.crossOrigin = 'anonymous';
    }
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const drawW = image.naturalWidth * scale;
  const drawH = image.naturalHeight * scale;
  ctx.drawImage(image, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const paragraphs = String(text ?? '').split('\n');
  const lines: string[] = [];
  for (const paragraph of paragraphs) {
    if (!paragraph) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const char of Array.from(paragraph)) {
      const next = current + char;
      if (current && ctx.measureText(next).width > maxWidth) {
        lines.push(current);
        current = char;
      } else {
        current = next;
      }
    }
    lines.push(current);
  }
  return lines;
}

async function drawBoard(
  board: DesignBoard,
  scale = 1,
  includeBackground = true,
): Promise<HTMLCanvasElement> {
  const width = Math.max(1, Math.round(board.width * scale));
  const height = Math.max(1, Math.round(board.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.scale(scale, scale);
  const boardW = board.width;
  const boardH = board.height;

  if (includeBackground) {
    const bgOpacity = Math.max(0, Math.min(100, Number(board.backgroundColorOpacity ?? 100))) / 100;
    if (bgOpacity > 0) {
      ctx.save();
      ctx.fillStyle = parseColorAlpha(board.backgroundColor || '#ffffff', bgOpacity * 100);
      ctx.fillRect(0, 0, boardW, boardH);
      ctx.restore();
    }
    if (board.backgroundImage) {
      const image = await loadImage(board.backgroundImage);
      if (image) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, Number(board.backgroundImageOpacity ?? 100) / 100));
        ctx.filter = filterCss(board.adjustments, board.filterPreset);
        ctx.translate(boardW / 2, boardH / 2);
        ctx.scale(board.backgroundFlipX ? -1 : 1, board.backgroundFlipY ? -1 : 1);
        ctx.translate(-boardW / 2, -boardH / 2);
        const crop = board.backgroundCrop;
        if (crop && crop.w > 0 && crop.h > 0) {
          ctx.drawImage(
            image,
            crop.x * image.naturalWidth,
            crop.y * image.naturalHeight,
            crop.w * image.naturalWidth,
            crop.h * image.naturalHeight,
            0,
            0,
            boardW,
            boardH,
          );
        } else {
          drawCover(ctx, image, boardW, boardH);
        }
        ctx.restore();
      }
    }
  }

  const layers = [...(board.layers || [])];
  for (const layer of layers) {
    if (!layer || layer.visible === false) continue;
    await drawLayer(ctx, layer);
  }
  return canvas;
}

async function drawLayer(ctx: CanvasRenderingContext2D, layer: DesignLayer) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, Number(layer.opacity ?? 1)));
  const cx = layer.x + layer.width / 2;
  const cy = layer.y + layer.height / 2;
  ctx.translate(cx, cy);
  ctx.rotate(((Number(layer.rotation) || 0) * Math.PI) / 180);
  ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
  ctx.translate(-layer.width / 2, -layer.height / 2);

  if (layer.type === 'shape') {
    ctx.fillStyle = layer.fill || 'transparent';
    if (layer.shapeKind === 'circle') {
      ctx.beginPath();
      ctx.ellipse(layer.width / 2, layer.height / 2, layer.width / 2, layer.height / 2, 0, 0, Math.PI * 2);
      if (layer.fill && layer.fill !== 'transparent') ctx.fill();
      if (layer.stroke && layer.strokeWidth > 0) {
        ctx.strokeStyle = layer.stroke;
        ctx.lineWidth = layer.strokeWidth;
        ctx.stroke();
      }
    } else {
      roundRectPath(ctx, 0, 0, layer.width, layer.height, layer.borderRadius || 0);
      if (layer.fill && layer.fill !== 'transparent') ctx.fill();
      if (layer.stroke && layer.strokeWidth > 0) {
        ctx.strokeStyle = layer.stroke;
        ctx.lineWidth = layer.strokeWidth;
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  if (layer.type === 'image') {
    const image = await loadImage(layer.src);
    if (image) {
      ctx.filter = filterCss(layer.adjustments, layer.filterPreset);
      roundRectPath(ctx, 0, 0, layer.width, layer.height, layer.borderRadius || 0);
      ctx.clip();
      const fit = layer.objectFit || 'contain';
      if (fit === 'cover') {
        drawCover(ctx, image, layer.width, layer.height);
      } else if (fit === 'fill') {
        ctx.drawImage(image, 0, 0, layer.width, layer.height);
      } else {
        const scale = Math.min(layer.width / image.naturalWidth, layer.height / image.naturalHeight, 1e9);
        const w = image.naturalWidth * scale;
        const h = image.naturalHeight * scale;
        ctx.drawImage(image, (layer.width - w) / 2, (layer.height - h) / 2, w, h);
      }
    }
    ctx.restore();
    return;
  }

  // Text layer
  const font = `${layer.fontStyle || 'normal'} ${layer.fontWeight || 400} ${layer.fontSize}px ${layer.fontFamily || 'sans-serif'}`;
  ctx.font = font;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = layer.color || '#18181b';
  const padX = layer.paddingX || 0;
  const padY = layer.paddingY || 0;
  const innerW = Math.max(1, layer.width - padX * 2);
  const innerH = Math.max(1, layer.height - padY * 2);
  const lineHeight = (layer.lineHeight || 1.25) * layer.fontSize;
  const spacing = Number(layer.letterSpacing) || 0;

  if (layer.backgroundColor && layer.backgroundColor !== 'transparent') {
    ctx.save();
    ctx.fillStyle = layer.backgroundColor;
    roundRectPath(ctx, 0, 0, layer.width, layer.height, layer.borderRadius || 0);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  roundRectPath(ctx, 0, 0, layer.width, layer.height, layer.borderRadius || 0);
  ctx.clip();
  ctx.translate(padX, padY);

  try {
    (ctx as unknown as { letterSpacing: string }).letterSpacing = `${spacing}px`;
  } catch {
    /* ignore */
  }

  if (layer.writingMode === 'vertical-rl') {
    const text = String(layer.text ?? '');
    const columns: string[][] = [];
    let current: string[] = [];
    for (const char of Array.from(text)) {
      if (char === '\n') {
        columns.push(current);
        current = [];
        continue;
      }
      const maxChars = Math.max(1, Math.floor(innerH / Math.max(1, layer.fontSize + spacing)));
      if (current.length >= maxChars) {
        columns.push(current);
        current = [];
      }
      current.push(char);
    }
    columns.push(current);
    const colWidth = lineHeight;
    const totalW = columns.length * colWidth;
    const startX = layer.textAlign === 'left' ? totalW : layer.textAlign === 'right' ? 0 : (innerW + totalW) / 2;
    columns.forEach((chars, columnIndex) => {
      const x = startX - columnIndex * colWidth - colWidth / 2;
      const totalH = chars.length * (layer.fontSize + spacing);
      let y =
        layer.writingMode === 'vertical-rl'
          ? (innerH - totalH) / 2 + layer.fontSize / 2
          : (innerH - totalH) / 2 + layer.fontSize / 2;
      ctx.textAlign = 'center';
      for (const char of chars) {
        ctx.fillStyle = layer.color || '#18181b';
        ctx.fillText(char, x, y);
        y += layer.fontSize + spacing;
      }
    });
  } else {
    const lines = wrapText(ctx, String(layer.text ?? ''), innerW);
    const totalH = lines.length * lineHeight;
    let y = (innerH - totalH) / 2 + lineHeight / 2;
    for (const line of lines) {
      let x = 0;
      if (layer.textAlign === 'center') {
        x = innerW / 2;
        ctx.textAlign = 'center';
      } else if (layer.textAlign === 'right') {
        x = innerW;
        ctx.textAlign = 'right';
      } else {
        x = 0;
        ctx.textAlign = 'left';
      }
      ctx.fillStyle = layer.color || '#18181b';
      ctx.fillText(line, x, y);
      y += lineHeight;
    }
  }
  ctx.restore();
  ctx.restore();
}

export async function boardPngBlob(
  board: DesignBoard,
  scale = 1,
  includeBackground = true,
  mime = 'image/png',
): Promise<Blob> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      /* ignore */
    }
  }
  const canvas = await drawBoard(board, scale, includeBackground);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('画布导出失败，未能生成图片文件'))),
      mime,
      mime === 'image/jpeg' ? 0.94 : undefined,
    );
  });
}

export async function boardDataUrl(
  board: DesignBoard,
  scale = 1,
  includeBackground = true,
): Promise<string> {
  const canvas = await drawBoard(board, scale, includeBackground);
  return canvas.toDataURL('image/png');
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function downloadBoard(
  board: DesignBoard,
  format: 'png' | 'jpg',
  filename: string,
  scale = 1,
  includeBackground = true,
) {
  const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const blob = await boardPngBlob(board, scale, includeBackground, mime);
  downloadBlob(blob, `${filename}.${format}`);
}


/**
 * 把真实透明主体结果合成到纯色底上。
 * 后端 matting 能力只产出透明 PNG，背景色由前端按能力契约本地合成；
 * 这里仅做确定性合成，不改变模型产出内容。
 */
export async function compositeOnColor(src: string, color: string): Promise<string> {
  const image = await loadImage(src);
  if (!image) return src;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, image.naturalWidth);
  canvas.height = Math.max(1, image.naturalHeight);
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0);
  return canvas.toDataURL('image/png');
}

export function downloadUrl(url: string, filename: string) {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
}
