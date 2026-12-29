import { CanvasTexture, SRGBColorSpace } from 'three';

/**
 * Softly feathered CanvasTexture for Freya's HeadMesh matching all 4 turnaround views:
 * creamy-white blaze runs from the muzzle, narrows gently between the eyes, sweeps over
 * the crown, and extends down the nape of the neck framed by warm golden-tan cheeks/temples.
 * On Three.js SphereGeometry, +Z (front face) is at u = 0.25 and -Z (back) is at u = 0.75.
 */
export function createFreyaHeadTexture(furHex: string, blazeHex: string): CanvasTexture {
  const w = 512, h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = furHex;
    ctx.fillRect(0, 0, w, h);

    const frontX = w * 0.25;
    const backX = w * 0.75;

    ctx.save();
    ctx.filter = 'blur(8px)';
    ctx.fillStyle = blazeHex;

    // Front forehead blaze (widens into crown at top & lower muzzle/cheeks at bottom)
    ctx.beginPath();
    ctx.moveTo(frontX - w * 0.068, 0);
    ctx.lineTo(frontX + w * 0.068, 0);
    ctx.bezierCurveTo(frontX + w * 0.052, h * 0.16, frontX + w * 0.036, h * 0.28, frontX + w * 0.032, h * 0.42);
    ctx.bezierCurveTo(frontX + w * 0.035, h * 0.56, frontX + w * 0.125, h * 0.62, frontX + w * 0.145, h * 0.78);
    ctx.lineTo(frontX + w * 0.145, h);
    ctx.lineTo(frontX - w * 0.145, h);
    ctx.lineTo(frontX - w * 0.145, h * 0.78);
    ctx.bezierCurveTo(frontX - w * 0.125, h * 0.62, frontX - w * 0.035, h * 0.56, frontX - w * 0.032, h * 0.42);
    ctx.bezierCurveTo(frontX - w * 0.036, h * 0.28, frontX - w * 0.052, h * 0.16, frontX - w * 0.068, 0);
    ctx.closePath();
    ctx.fill();

    // Soft white crown cap so top-view & pole never show a pinched seam
    ctx.fillRect(0, 0, w, h * 0.055);

    // Back nape white stripe descending cleanly down back of head into white neck ruff
    ctx.beginPath();
    ctx.moveTo(backX - w * 0.085, 0);
    ctx.lineTo(backX + w * 0.085, 0);
    ctx.bezierCurveTo(backX + w * 0.072, h * 0.28, backX + w * 0.05, h * 0.52, backX + w * 0.062, h);
    ctx.lineTo(backX - w * 0.062, h);
    ctx.bezierCurveTo(backX - w * 0.05, h * 0.52, backX - w * 0.072, h * 0.28, backX - w * 0.085, 0);
    ctx.closePath();
    ctx.fill();

    // Light creamy-white chin/throat fade around the very bottom hemisphere
    const throatGrad = ctx.createLinearGradient(0, h * 0.72, 0, h);
    throatGrad.addColorStop(0, 'rgba(255,248,238,0)');
    throatGrad.addColorStop(1, blazeHex);
    ctx.fillStyle = throatGrad;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.restore();
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
