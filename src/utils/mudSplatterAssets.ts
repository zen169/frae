import { CanvasTexture, PlaneGeometry, SRGBColorSpace } from 'three';

/**
 * Gently cupped shared quad (`z = -0.22 * (x^2 + y^2)`) so mud splatter decals
 * hug rounded cheeks, chest, belly, and socks cleanly without flat corners poking out.
 */
export function createCurvedSplatGeometry(): PlaneGeometry {
  const geo = new PlaneGeometry(2, 2, 4, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    pos.setZ(i, -0.22 * (x * x + y * y));
  }
  geo.computeVertexNormals();
  return geo;
}

const SPLAT_SEEDS = [
  { lobes: [[0, 0, 0.44], [-0.26, -0.14, 0.25], [0.28, -0.06, 0.22], [0.06, 0.28, 0.24], [-0.18, 0.22, 0.2]], drops: [[-0.58, 0.34, 0.09], [0.62, -0.28, 0.08], [0.38, 0.5, 0.07], [-0.46, -0.44, 0.075], [0.08, -0.58, 0.065]] },
  { lobes: [[0, 0, 0.42], [0.28, 0.16, 0.24], [-0.28, 0.08, 0.26], [0.12, -0.28, 0.22], [-0.1, -0.22, 0.18]], drops: [[0.56, 0.46, 0.08], [-0.6, 0.32, 0.07], [-0.42, -0.52, 0.085], [0.48, -0.42, 0.065], [0.02, 0.62, 0.06], [0.68, 0.02, 0.055]] },
  { lobes: [[-0.04, 0.02, 0.4], [0.24, -0.12, 0.28], [-0.24, 0.2, 0.24], [-0.2, -0.2, 0.2], [0.18, 0.26, 0.2]], drops: [[-0.58, -0.06, 0.08], [0.58, 0.28, 0.085], [-0.28, 0.58, 0.07], [0.22, -0.58, 0.075], [0.54, -0.34, 0.06]] }
] as const;

/** Neutral white/cream irregular organic mud-splash alpha mask tinted per-spot by `material.color`. */
export function createMudSplatterTexture(variant: 0 | 1 | 2): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const seed = SPLAT_SEEDS[variant];
    ctx.clearRect(0, 0, 128, 128);
    const drawBlob = (nx: number, ny: number, nr: number, centerA: number) => {
      const cx = 64 + nx * 56, cy = 64 + ny * 56, r = nr * 56;
      const g = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r);
      g.addColorStop(0, `rgba(218,210,202,${centerA})`);
      g.addColorStop(0.68, `rgba(245,240,234,${centerA * 0.94})`);
      g.addColorStop(0.88, `rgba(255,255,255,${centerA * 0.45})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    };
    seed.lobes.forEach(([x, y, r]) => drawBlob(x, y, r, 1));
    seed.drops.forEach(([x, y, r]) => drawBlob(x, y, r, 0.95));
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft vertical Gaussian S-curve odor mist `CanvasTexture` with exact `alpha = 0` at every border
 * so rising stink wisps never look like hard-edged circles.
 */
export function createWispySmokeTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 256);
    const steps = 18;
    for (let i = 0; i < steps; i++) {
      const u = i / (steps - 1);
      const y = 224 - u * 192;
      const x = 64 + Math.sin(u * Math.PI * 2.1) * 18;
      const r = 18 + Math.sin(u * Math.PI) * 26;
      const a = Math.sin(u * Math.PI) * 0.24;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.45, `rgba(255,255,255,${a * 0.52})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

