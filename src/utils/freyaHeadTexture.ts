import { CanvasTexture, SRGBColorSpace } from 'three';

/**
 * Builds a smooth, softly feathered CanvasTexture for Freya's HeadMesh so the
 * creamy-white forehead blaze wraps flush over the head geometry with zero jagged edges.
 * On Three.js SphereGeometry, +Z (front face) lies at u = 0.25.
 */
export function createFreyaHeadTexture(furHex: string, blazeHex: string): CanvasTexture {
  const width = 512;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = furHex;
    ctx.fillRect(0, 0, width, height);

    const cx = width * 0.25; // exact +Z front meridian on Three.js SphereGeometry

    // Softly blurred creamy-white forehead blaze that narrows near crown & widens smoothly into snout.
    ctx.save();
    ctx.filter = 'blur(3.5px)';
    ctx.fillStyle = blazeHex;
    ctx.beginPath();
    ctx.moveTo(cx, height * 0.14);
    ctx.bezierCurveTo(
      cx + width * 0.036,
      height * 0.15,
      cx + width * 0.032,
      height * 0.36,
      cx + width * 0.033,
      height * 0.45
    );
    ctx.bezierCurveTo(
      cx + width * 0.035,
      height * 0.54,
      cx + width * 0.078,
      height * 0.58,
      cx + width * 0.075,
      height * 0.67
    );
    ctx.quadraticCurveTo(cx, height * 0.72, cx - width * 0.075, height * 0.67);
    ctx.bezierCurveTo(
      cx - width * 0.078,
      height * 0.58,
      cx - width * 0.035,
      height * 0.54,
      cx - width * 0.033,
      height * 0.45
    );
    ctx.bezierCurveTo(
      cx - width * 0.032,
      height * 0.36,
      cx - width * 0.036,
      height * 0.15,
      cx,
      height * 0.14
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

