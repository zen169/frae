import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

/**
 * Generates a lightweight tiled wood-plank / floor-tile texture for the 3D room floor.
 * Single draw call for the whole floor surface at 60fps on mobile GPUs.
 */
export function createFloorTexture(
  colorA: string,
  colorB: string,
  lineColor: string,
  isTile = false
): CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = colorA;
    ctx.fillRect(0, 0, size, size);

    if (isTile) {
      const cells = 4;
      const step = size / cells;
      for (let r = 0; r < cells; r++) {
        for (let c = 0; c < cells; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? colorA : colorB;
          ctx.fillRect(c * step + 1, r * step + 1, step - 2, step - 2);
        }
      }
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.28;
      for (let i = 0; i <= cells; i++) {
        const p = i * step;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(size, p);
        ctx.stroke();
      }
    } else {
      const rows = 4;
      const rowH = size / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rowH;
        const offset = (r % 2) * (size / 2);
        ctx.fillStyle = r % 2 === 0 ? colorA : colorB;
        ctx.fillRect(0, y, size, rowH);

        // Subtle plank grain variation
        ctx.fillStyle = lineColor;
        ctx.globalAlpha = 0.06;
        ctx.fillRect(0, y + rowH * 0.28, size, 4);
        ctx.fillRect(0, y + rowH * 0.68, size, 2.5);

        // Horizontal seam & staggered vertical joint
        ctx.globalAlpha = 0.34;
        ctx.fillRect(0, y, size, 2.5);
        ctx.fillRect(offset, y, 2.5, rowH);
        ctx.globalAlpha = 1;
      }
    }
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(9, 7);
  return tex;
}

/** Soft radial gradient contact shadow texture (zero GPU shadow-map overhead). */
export function createSoftShadowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(54, 28, 12, 0.56)');
    grad.addColorStop(0.55, 'rgba(54, 28, 12, 0.22)');
    grad.addColorStop(1, 'rgba(54, 28, 12, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  return new CanvasTexture(canvas);
}

/** Soft gradient texture for kitchen backsplash or toilet pastel wall tiles. */
export function createBacksplashTexture(base: string, alt: string, grout: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cols = 8;
    const rows = 4;
    const cw = canvas.width / cols;
    const ch = canvas.height / rows;
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? base : alt;
        ctx.fillRect(c * cw + shift, r * ch, cw, ch);
        ctx.strokeStyle = grout;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.45;
        ctx.strokeRect(c * cw + shift, r * ch, cw, ch);
        ctx.globalAlpha = 1;
      }
    }
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(4, 1);
  return tex;
}

