import {
  ANCHOR_GUIDES,
  CANVAS_SIZE,
  type BackdropMode,
  type ResolvedLayerEntry,
} from './layerEngine';

const imageCache = new Map<string, Promise<HTMLImageElement>>();

export function loadLayerImage(url: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(url);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      imageCache.delete(url);
      reject(new Error(`Failed to load layer: ${url}`));
    };
    img.src = url;
  });

  imageCache.set(url, promise);
  return promise;
}

export function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  size: number,
  mode: BackdropMode
): void {
  if (mode === 'chalk') {
    ctx.fillStyle = '#F2F1EE';
    ctx.fillRect(0, 0, size, size);
    return;
  }

  if (mode === 'dark') {
    ctx.fillStyle = '#18181B';
    ctx.fillRect(0, 0, size, size);
    return;
  }

  // Transparency checkerboard
  const tile = Math.max(12, Math.round(size / 32));
  for (let y = 0; y < size; y += tile) {
    for (let x = 0; x < size; x += tile) {
      const even = (x / tile + y / tile) % 2 === 0;
      ctx.fillStyle = even ? '#FFFFFF' : '#E6E5E0';
      ctx.fillRect(x, y, tile, tile);
    }
  }
}

export function drawAnchorGuides(
  ctx: CanvasRenderingContext2D,
  size: number,
  darkMode: boolean
): void {
  ctx.save();
  const stroke = darkMode ? 'rgba(255,255,255,0.22)' : 'rgba(20,20,22,0.20)';
  const labelColor = darkMode ? 'rgba(255,255,255,0.72)' : 'rgba(20,20,22,0.68)';

  ctx.strokeStyle = stroke;
  ctx.fillStyle = labelColor;
  ctx.lineWidth = Math.max(1, size / 1024);
  ctx.setLineDash([6, 6]);

  // Vertical center spine
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.stroke();

  const fontSize = Math.max(12, Math.round(size * 0.017));
  ctx.font = `500 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textBaseline = 'bottom';

  for (const guide of ANCHOR_GUIDES) {
    const y = Math.round(guide.yRatio * size);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
    ctx.fillText(guide.label, Math.round(size * 0.02), y - 4);
  }
  ctx.restore();
}

export interface RenderOptions {
  drawStack: ResolvedLayerEntry[];
  backdrop?: BackdropMode | 'transparent';
  showAnchors?: boolean;
}

/**
 * Draw the resolved transparent layer stack onto any 2D canvas context
 * scaled cleanly from the canonical 1024x1024 coordinate space.
 */
export async function renderStackToCanvas(
  canvas: HTMLCanvasElement,
  options: RenderOptions,
  targetSize: number = CANVAS_SIZE
): Promise<void> {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const visibleEntries = options.drawStack.filter((e) => e.visible);

  // Load all needed images in parallel before clearing so frame swaps never flicker
  const images = await Promise.all(
    visibleEntries.map(async (entry) => {
      try {
        const img = await loadLayerImage(entry.drawUrl);
        return { entry, img };
      } catch {
        return null;
      }
    })
  );

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const scaleFactor = canvas.width / CANVAS_SIZE;
  ctx.scale(scaleFactor, scaleFactor);

  if (options.backdrop && options.backdrop !== 'transparent') {
    drawBackdrop(ctx, CANVAS_SIZE, options.backdrop);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  for (const pair of images) {
    if (!pair) continue;
    const { entry, img } = pair;
    const { offsetX, offsetY, scale } = entry.transform;
    ctx.save();
    ctx.translate(CANVAS_SIZE / 2 + offsetX, CANVAS_SIZE / 2 + offsetY);
    ctx.scale(scale, scale);
    ctx.drawImage(
      img,
      -CANVAS_SIZE / 2,
      -CANVAS_SIZE / 2,
      CANVAS_SIZE,
      CANVAS_SIZE
    );
    ctx.restore();
  }

  if (options.showAnchors && targetSize >= 256) {
    drawAnchorGuides(ctx, CANVAS_SIZE, options.backdrop === 'dark');
  }

  ctx.restore();
}

export async function exportStackToPngDataUrl(
  drawStack: ResolvedLayerEntry[],
  backdrop: BackdropMode | 'transparent',
  size = CANVAS_SIZE
): Promise<string> {
  const offscreen = document.createElement('canvas');
  offscreen.width = size;
  offscreen.height = size;
  await renderStackToCanvas(
    offscreen,
    {
      drawStack,
      backdrop,
      showAnchors: false,
    },
    size
  );
  return offscreen.toDataURL('image/png');
}
