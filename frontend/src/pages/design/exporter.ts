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
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, width, height, r);
    return;
  }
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

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (!src) {
      reject(new Error('Missing image source'));
      return;
    }
    const image = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load image: ${src.slice(0, 96)}`));
    image.src = src;
  });
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, width: number, spacing: number) {
  const lines: string[] = [];
  // 换行只累计正字距，实际绘制仍使用有符号字距。
  const gap = Math.max(0, spacing);
  for (const paragraph of text.split('\n')) {
    let line = '';
    let used = 0;
    for (const char of paragraph) {
      const charWidth = ctx.measureText(char).width;
      const advance = charWidth + (line ? gap : 0);
      if (line && used + advance > width) {
        lines.push(line);
        line = char;
        used = charWidth;
      } else {
        line += char;
        used += advance;
      }
    }
    lines.push(line);
  }
  return lines;
}

function drawText(ctx: CanvasRenderingContext2D, layer: DesignLayer) {
  const background = String(layer.backgroundColor || '').trim();
  if (background && background !== 'transparent') {
    ctx.save();
    ctx.fillStyle = background;
    roundRectPath(ctx, 0, 0, layer.width, layer.height, Number(layer.borderRadius) || 0);
    ctx.fill();
    ctx.restore();
  }
  const size = Math.max(8, Number(layer.fontSize) || 48);
  const style = layer.fontStyle === 'italic' ? 'italic' : 'normal';
  ctx.font = `${style} ${Number(layer.fontWeight) || 600} ${size}px ${layer.fontFamily || 'system-ui, sans-serif'}`;
  ctx.fillStyle = layer.color || '#18181b';
  const text = String(layer.text || '');
  const spacing = Number(layer.letterSpacing) || 0;
  if (layer.writingMode === 'vertical-rl') {
    const step = size * (Number(layer.lineHeight) || 1.35);
    const advance = size + 0.6 * (spacing || 4);
    const columns = text.split('\n');
    const firstX = (layer.width + columns.length * step) / 2 - step / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    columns.forEach((column, index) => {
      const chars = Array.from(column);
      let y = Math.max(0.6 * size, (layer.height - chars.length * advance) / 2 + 0.5 * size);
      for (const char of chars) {
        ctx.fillText(char, firstX - index * step, y);
        y += advance;
      }
    });
    return;
  }

  const padX = Number(layer.paddingX) || 0;
  const padY = Number(layer.paddingY) || 0;
  const width = Math.max(20, layer.width - 2 * padX);
  const lineHeight = size * (Number(layer.lineHeight) || 1.25);
  const lines = wrapText(ctx, text, width, spacing);
  const top = padY + Math.max(0, (layer.height - 2 * padY - lines.length * lineHeight) / 2);
  const align = layer.textAlign || 'center';
  const startX = (length: number, alignment: string) => {
    if (alignment === 'center') return padX + (width - length) / 2;
    if (alignment === 'right') return padX + width - length;
    return padX;
  };
  ctx.textBaseline = 'top';
  lines.forEach((line, index) => {
    if (!line) return;
    const y = top + index * lineHeight + Math.max(0, (lineHeight - size) * 0.35);
    if (Math.abs(spacing) < 0.25) {
      ctx.textAlign = align as CanvasTextAlign;
      ctx.fillText(line, startX(0, align), y);
    } else {
      const chars = Array.from(line);
      const widths = chars.map((char) => ctx.measureText(char).width);
      const length = widths.reduce((sum, w) => sum + w, 0) + spacing * (chars.length - 1);
      let x = startX(length, align);
      ctx.textAlign = 'left';
      chars.forEach((char, i) => {
        ctx.fillText(char, x, y);
        x += widths[i] + spacing;
      });
    }
    if (layer.textDecoration === 'underline') {
      const length = Math.min(width, ctx.measureText(line).width + (line.length - 1) * spacing);
      ctx.fillRect(startX(length, layer.textAlign), y + size + 2, length, Math.max(2, Math.round(0.06 * size)));
    }
  });
}

async function drawBackground(ctx: CanvasRenderingContext2D, board: DesignBoard, width: number, height: number) {
  const opacity = Math.max(0, Math.min(1, Number(board.backgroundColorOpacity ?? 100) / 100));
  if (opacity > 0 && board.backgroundColor && board.backgroundColor !== 'transparent') {
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = board.backgroundColor;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
  if (!board.backgroundImage) return;
  try {
    const image = await loadImage(board.backgroundImage);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, Number(board.backgroundImageOpacity ?? 100) / 100));
    ctx.filter = filterCss(board.adjustments, board.filterPreset);
    if (board.backgroundFlipX || board.backgroundFlipY) {
      ctx.translate(board.backgroundFlipX ? width : 0, board.backgroundFlipY ? height : 0);
      ctx.scale(board.backgroundFlipX ? -1 : 1, board.backgroundFlipY ? -1 : 1);
    }
    const crop = board.backgroundCrop;
    if (crop && crop.w > 0 && crop.h > 0) {
      ctx.drawImage(
        image,
        Math.max(0, crop.x * image.naturalWidth), Math.max(0, crop.y * image.naturalHeight),
        Math.max(1, crop.w * image.naturalWidth), Math.max(1, crop.h * image.naturalHeight),
        0, 0, width, height,
      );
    } else {
      const aspect = image.naturalWidth / Math.max(1, image.naturalHeight);
      const wide = aspect > width / height;
      const w = wide ? height * aspect : width;
      const h = wide ? height : width / Math.max(0.01, aspect);
      ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
    }
    ctx.restore();
  } catch (error) {
    console.warn('[designCanvasExporter] Background image skipped:', error instanceof Error ? error.message : error);
  }
}

async function drawLayer(ctx: CanvasRenderingContext2D, layer: DesignLayer) {
  const w = Number(layer.width) || 0;
  const h = Number(layer.height) || 0;
  const radius = Number(layer.borderRadius) || 0;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, Number(layer.opacity ?? 1)));
  ctx.translate((Number(layer.x) || 0) + w / 2, (Number(layer.y) || 0) + h / 2);
  if (layer.rotation) ctx.rotate((Number(layer.rotation) * Math.PI) / 180);
  ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
  ctx.translate(-w / 2, -h / 2);

  if (layer.type === 'shape') {
    if (layer.shapeKind === 'circle') {
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else {
      roundRectPath(ctx, 0, 0, w, h, radius);
    }
    if (layer.fill && layer.fill !== 'transparent') {
      ctx.fillStyle = layer.fill;
      ctx.fill();
    }
    if (layer.stroke && Number(layer.strokeWidth) > 0) {
      ctx.strokeStyle = layer.stroke;
      ctx.lineWidth = Number(layer.strokeWidth);
      ctx.stroke();
    }
  } else if (layer.type === 'text') {
    drawText(ctx, layer);
  } else if (layer.type === 'image' && layer.src) {
    try {
      const image = await loadImage(layer.src);
      if (radius > 0) {
        roundRectPath(ctx, 0, 0, w, h, radius);
        ctx.clip();
      }
      ctx.filter = filterCss(layer.adjustments, layer.filterPreset);
      if (layer.objectFit === 'cover') {
        const aspect = w / Math.max(1, h);
        const wide = image.naturalWidth / Math.max(1, image.naturalHeight) > aspect;
        const sw = wide ? image.naturalHeight * aspect : image.naturalWidth;
        const sh = wide ? image.naturalHeight : image.naturalWidth / Math.max(0.01, aspect);
        ctx.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, 0, 0, w, h);
      } else {
        ctx.drawImage(image, 0, 0, w, h);
      }
    } catch (error) {
      console.warn('[designCanvasExporter] Layer image skipped:', error instanceof Error ? error.message : error);
    }
  }
  ctx.restore();
}

export async function boardDataUrl(
  board: DesignBoard,
  scale = 1,
  includeBackground = true,
  format: 'png' | 'jpg' | 'jpeg' = 'png',
): Promise<string> {
  const width = Number(board.width) || 1242;
  const height = Number(board.height) || 2208;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.save();
  ctx.scale(scale, scale);
  if (includeBackground) await drawBackground(ctx, board, width, height);
  for (const layer of Array.isArray(board.layers) ? board.layers : []) {
    if (layer && layer.visible !== false) await drawLayer(ctx, layer);
  }
  ctx.restore();
  return canvas.toDataURL(format === 'png' ? 'image/png' : 'image/jpeg', 0.92);
}

export function downloadUrl(url: string, filename = 'design-poster.png') {
  if (!url || typeof document === 'undefined') return;
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  downloadUrl(url, filename);
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function downloadBoard(
  board: DesignBoard,
  format: 'png' | 'jpg' | 'jpeg',
  filename: string,
  scale = 1,
  includeBackground = true,
) {
  const url = await boardDataUrl(board, scale, includeBackground, format);
  const name = String(filename || board.name || 'aifantas-poster')
    .replace(/[<>:"/\\|?*\u0000-\u001f]+/g, '-')
    .replace(/\s+/g, '-')
    .slice(0, 64) || 'aifantas-poster';
  downloadUrl(url, `${name}.${format === 'png' ? 'png' : 'jpg'}`);
  return url;
}

export async function vectorizeImage(
  src: string,
  options: { levels?: number; maxDim?: number } = {},
): Promise<{
  dataUrl: string;
  svg: string;
  width: number;
  height: number;
  colorCount: number;
}> {
  const image = await loadImage(src);
  const sourceWidth = Math.max(1, image.naturalWidth || 400);
  const sourceHeight = Math.max(1, image.naturalHeight || 400);
  const { maxDim = 200 } = options;
  const ratio = Math.min(1, maxDim / Math.max(sourceWidth, sourceHeight));
  const width = Math.max(16, Math.round(sourceWidth * ratio));
  const height = Math.max(16, Math.round(sourceHeight * ratio));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('当前浏览器不支持画布读取，未生成 SVG 文件。');
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height).data;
  const step = Math.max(16, Math.round(256 / Math.max(2, Math.min(16, Number(options.levels) || 6))));
  const colors = new Map<string, string[]>();
  const quantize = (value: number) => Math.min(255, Math.round(value / step) * step);
  const color = (red: number, green: number, blue: number) =>
    `#${[red, green, blue].map((value) => value.toString(16).padStart(2, '0')).join('')}`;

  for (let y = 0; y < height; y += 1) {
    let previous = '';
    let start = 0;
    for (let x = 0; x <= width; x += 1) {
      let current = '';
      if (x < width) {
        const offset = (y * width + x) * 4;
        if (pixels[offset + 3] >= 28) {
          current = color(
            quantize(pixels[offset]),
            quantize(pixels[offset + 1]),
            quantize(pixels[offset + 2]),
          );
        }
      }
      if (current !== previous) {
        if (previous) {
          if (!colors.has(previous)) colors.set(previous, []);
          colors.get(previous)!.push(`M${start} ${y}h${x - start}v1H${start}z`);
        }
        previous = current;
        start = x;
      }
    }
  }

  const paths: string[] = [];
  colors.forEach((commands, fill) => {
    paths.push(`<path fill="${fill}" d="${commands.join('')}"/>`);
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${paths.join('')}</svg>`;
  return {
    dataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    svg,
    width: sourceWidth,
    height: sourceHeight,
    colorCount: colors.size,
  };
}

/**
 * 把真实透明主体结果合成到纯色底上。
 * 后端 matting 能力只产出透明 PNG，背景色由前端按能力契约本地合成；
 * 这里仅做确定性合成，不改变模型产出内容。
 */
export async function compositeOnColor(src: string, color: string): Promise<string> {
  const image = await loadImage(src);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, image.naturalWidth);
  canvas.height = Math.max(1, image.naturalHeight);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('白底图合成失败，浏览器无法创建画布。');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0);
  return canvas.toDataURL('image/png');
}
