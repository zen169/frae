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

/** Cozy purple/plum patterned stall wall texture with soft organic stone blobs & tiny leaf tufts. */
export function createPlumStallTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#82619E'); grad.addColorStop(0.6, '#75568E'); grad.addColorStop(1, '#684B80');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 256, 512);

    const drawBlob = (x: number, y: number, w: number, h: number, col: string) => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 24); ctx.fill();
    };
    drawBlob(18, 22, 108, 92, 'rgba(182, 152, 198, 0.52)');
    drawBlob(142, 48, 96, 86, 'rgba(206, 178, 196, 0.44)');
    drawBlob(28, 152, 118, 104, 'rgba(218, 194, 188, 0.46)');
    drawBlob(154, 176, 84, 96, 'rgba(168, 134, 186, 0.52)');
    drawBlob(12, 294, 100, 96, 'rgba(168, 134, 186, 0.45)');
    drawBlob(128, 312, 112, 92, 'rgba(214, 188, 192, 0.44)');
    drawBlob(42, 418, 128, 72, 'rgba(186, 156, 200, 0.46)');

    // Tiny cute green leaf clusters peeking along the stone seams
    const tufts: [number, number][] = [[64, 126], [190, 148], [116, 278], [52, 398]];
    tufts.forEach(([tx, ty]) => {
      [-0.55, 0, 0.55].forEach((ang, i) => {
        ctx.save(); ctx.translate(tx + (i - 1) * 9, ty); ctx.rotate(ang);
        ctx.fillStyle = i === 1 ? '#57A95A' : '#408A47';
        ctx.beginPath(); ctx.ellipse(0, 0, 7, 16, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
    });
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

