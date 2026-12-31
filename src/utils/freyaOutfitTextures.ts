import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

/**
 * Generates crisp original `512×512` dog-shirt `CanvasTexture`s mapped to `u = 0.5`
 * (top dead-center of Freya's back) and `v = 0` (rear hem) -> `v = 1` (neckline).
 * Drawing upright on the canvas renders upright facing her head!
 */
export function createDogOutfitTexture(id: string, color: string, accent: string): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle soft cotton jersey vertical knit lines across all shirts
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let x = 0; x < 512; x += 6) ctx.fillRect(x, 0, 2, 512);
    ctx.fillStyle = 'rgba(0,0,0,0.03)';
    for (let x = 3; x < 512; x += 6) ctx.fillRect(x, 0, 1, 512);

    const cx = 256; // dead-center on back!

    if (id === 'outfit_pink_tee') {
      // Adorable original white-and-gold crowned puppy/kitty-inspired emblem on pastel pink jersey!
      drawPinkShirtEmblem(ctx, cx, 260, accent);
    } else if (id === 'outfit_vest') {
      // Quilted horizontal puffer baffles & stitched seams
      for (const y of [100, 195, 290, 385]) {
        const g = ctx.createLinearGradient(0, y - 30, 0, y + 30);
        g.addColorStop(0, 'rgba(255,255,255,0.12)');
        g.addColorStop(0.5, 'rgba(255,255,255,0.0)');
        g.addColorStop(1, 'rgba(0,0,0,0.16)');
        ctx.fillStyle = g;
        ctx.fillRect(0, y - 30, 512, 60);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(0, y + 28, 512, 3);
      }
      // Sleek brass zipper track along center back
      ctx.fillStyle = '#D9B155';
      ctx.fillRect(cx - 5, 26, 10, 456);
      ctx.fillStyle = '#F7DC88';
      for (let y = 34; y < 476; y += 12) ctx.fillRect(cx - 3, y, 6, 5);
    } else if (id === 'outfit_hoodie') {
      // Soft heather fleece speckles + crisp golden 5-point star + twinkle sparkles on back
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let i = 0; i < 420; i++) ctx.fillRect((i * 73) % 512, (i * 197) % 512, 2, 2);
      drawStar(ctx, cx, 262, 5, 58, 26, accent, '#D9A84E');
      drawStar(ctx, cx - 64, 184, 4, 13, 4, '#FFF7CC', '#FFE599');
      drawStar(ctx, cx + 68, 212, 4, 10, 3, '#FFF7CC', '#FFE599');
      drawStar(ctx, cx + 52, 344, 4, 11, 3.5, '#FFF7CC', '#FFE599');
    } else {
      // Cozy knit sweater: warm cream stripe band + cute embroidered cream heart on back
      ctx.fillStyle = accent;
      ctx.fillRect(0, 224, 512, 58);
      ctx.fillStyle = 'rgba(224,122,106,0.22)';
      ctx.fillRect(0, 232, 512, 6);
      ctx.fillRect(0, 268, 512, 6);
      drawHeart(ctx, cx, 255, 34, color, accent);
      drawHeart(ctx, cx, 132, 24, accent, 'rgba(255,255,255,0.5)');
    }
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, stroke: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, r * 0.72);
  ctx.bezierCurveTo(-r * 1.2, r * 0.1, -r * 1.25, -r * 0.9, 0, -r * 0.25);
  ctx.bezierCurveTo(r * 1.25, -r * 0.9, r * 1.2, r * 0.1, 0, r * 0.72);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outerR: number, innerR: number, fill: string, stroke: string) {
  ctx.save();
  ctx.beginPath();
  let rot = -Math.PI / 2;
  const step = Math.PI / spikes;
  ctx.moveTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
  for (let i = 0; i < spikes; i++) {
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

function drawPinkShirtEmblem(ctx: CanvasRenderingContext2D, cx: number, cy: number, trimCol: string) {
  ctx.save();
  // Soft cream/white heart halo backing
  drawHeart(ctx, cx, cy + 8, 92, 'rgba(255,255,255,0.28)', 'rgba(255,255,255,0.0)');

  // Cute rounded white puppy/kitty ears + head silhouette with crisp cocoa outline
  const ink = '#3B2830';
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 56, cy - 18);
  ctx.lineTo(cx - 52, cy - 66);
  ctx.quadraticCurveTo(cx - 42, cy - 72, cx - 22, cy - 48);
  ctx.quadraticCurveTo(cx, cy - 54, cx + 22, cy - 48);
  ctx.quadraticCurveTo(cx + 42, cy - 72, cx + 52, cy - 66);
  ctx.lineTo(cx + 56, cy - 18);
  ctx.ellipse(cx, cy + 2, 66, 48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 66, 48, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Ear strokes & inner blush
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * 54, cy - 16);
    ctx.lineTo(cx + s * 50, cy - 62);
    ctx.quadraticCurveTo(cx + s * 40, cy - 68, cx + s * 22, cy - 44);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.stroke();
  }

  // Tiny gold crown on upper-left ear
  ctx.save();
  ctx.translate(cx - 34, cy - 66);
  ctx.rotate(-0.32);
  ctx.beginPath();
  ctx.moveTo(-22, 14); ctx.lineTo(-26, -10); ctx.lineTo(-10, 2);
  ctx.lineTo(0, -18); ctx.lineTo(10, 2); ctx.lineTo(26, -10); ctx.lineTo(22, 14);
  ctx.closePath();
  ctx.fillStyle = '#FCD34D';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = ink;
  ctx.stroke();
  for (const [px, py] of [[-26, -12], [0, -20], [26, -12]]) {
    ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#FCD34D'; ctx.fill(); ctx.stroke();
  }
  ctx.restore();

  // Sweet rosy bow on upper-right ear
  ctx.save();
  ctx.translate(cx + 38, cy - 38);
  ctx.rotate(0.32);
  ctx.fillStyle = '#E84A5F';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(s * 16, 0, 14, 10, s * 0.15, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#FF758F'; ctx.fill(); ctx.stroke();
  ctx.restore();

  // Cute eyes, rosy cheeks, tiny nose & whiskers
  ctx.fillStyle = ink;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + s * 24, cy + 4, 6.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFB3C6';
    ctx.beginPath();
    ctx.ellipse(cx + s * 40, cy + 16, 9, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.lineWidth = 4;
    for (const dy of [-2, 10]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 52, cy + dy);
      ctx.lineTo(cx + s * 76, cy + dy - (dy < 0 ? 4 : -4));
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#FBBF24';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 12, 8, 6, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Subtle cute tiny sparkle heart below emblem
  drawHeart(ctx, cx, cy + 74, 16, '#FFFFFF', trimCol);
  ctx.restore();
}

