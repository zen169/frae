import { CanvasTexture, SRGBColorSpace } from 'three';

/**
 * Softly feathered CanvasTexture for Freya's HeadMesh matching the reference puppy:
 * clean creamy-white blaze runs from the plump muzzle, narrows softly between the warm
 * chestnut eyes, widens gently over the crown, and descends down the nape framed by golden-tan cheeks.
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
    ctx.filter = 'blur(7px)';
    ctx.fillStyle = blazeHex;

    // Front forehead blaze (tapers gracefully between eyes, widens smoothly onto plump muzzle)
    ctx.beginPath();
    ctx.moveTo(frontX - w * 0.056, 0);
    ctx.lineTo(frontX + w * 0.056, 0);
    ctx.bezierCurveTo(frontX + w * 0.046, h * 0.16, frontX + w * 0.032, h * 0.3, frontX + w * 0.03, h * 0.43);
    ctx.bezierCurveTo(frontX + w * 0.034, h * 0.54, frontX + w * 0.098, h * 0.6, frontX + w * 0.122, h * 0.76);
    ctx.lineTo(frontX + w * 0.128, h);
    ctx.lineTo(frontX - w * 0.128, h);
    ctx.lineTo(frontX - w * 0.122, h * 0.76);
    ctx.bezierCurveTo(frontX - w * 0.098, h * 0.6, frontX - w * 0.034, h * 0.54, frontX - w * 0.03, h * 0.43);
    ctx.bezierCurveTo(frontX - w * 0.032, h * 0.3, frontX - w * 0.046, h * 0.16, frontX - w * 0.056, 0);
    ctx.closePath();
    ctx.fill();

    // Soft white crown cap so top-view & pole never pinch
    ctx.fillRect(0, 0, w, h * 0.045);

    // Back nape white stripe descending into the neck ruff
    ctx.beginPath();
    ctx.moveTo(backX - w * 0.075, 0);
    ctx.lineTo(backX + w * 0.075, 0);
    ctx.bezierCurveTo(backX + w * 0.064, h * 0.28, backX + w * 0.048, h * 0.52, backX + w * 0.056, h);
    ctx.lineTo(backX - w * 0.056, h);
    ctx.bezierCurveTo(backX - w * 0.048, h * 0.52, backX - w * 0.064, h * 0.28, backX - w * 0.075, 0);
    ctx.closePath();
    ctx.fill();

    // Soft cream throat blend at very bottom hemisphere
    const throatGrad = ctx.createLinearGradient(0, h * 0.76, 0, h);
    throatGrad.addColorStop(0, 'rgba(255,248,238,0)');
    throatGrad.addColorStop(1, blazeHex);
    ctx.fillStyle = throatGrad;
    ctx.fillRect(0, h * 0.76, w, h * 0.24);
    ctx.restore();
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
