import { BufferGeometry, Float32BufferAttribute } from 'three';

interface TorsoSlice {
  z: number; // Three.js local Z relative to Anchor_Outfit (forward = +Z)
  yc: number; // Three.js local Y center relative to Anchor_Outfit (0.625m world)
  rx: number;
  ry: number;
}

/**
 * Blender ray-cast verified torso cross-sections of `public/models/freya.glb`
 * (0 clipped vertices in `Stand`, padded gently for smooth clearance in `Sit` & `Lay`).
 */
export const CUSTOM_GLB_TORSO_SLICES: readonly TorsoSlice[] = [
  { z: -0.125, yc: -0.015, rx: 0.184, ry: 0.188 },
  { z: -0.070, yc: -0.022, rx: 0.178, ry: 0.187 },
  { z: -0.010, yc: -0.035, rx: 0.178, ry: 0.187 },
  { z:  0.050, yc: -0.048, rx: 0.188, ry: 0.194 },
  { z:  0.100, yc: -0.055, rx: 0.196, ry: 0.206 },
  { z:  0.150, yc: -0.058, rx: 0.200, ry: 0.218 },
  { z:  0.205, yc: -0.050, rx: 0.204, ry: 0.226 }
];

const SUPER_EXP = 0.86;
const signedPow = (v: number, p: number) => Math.sign(v) * Math.pow(Math.abs(v), p);

/** Interpolate exact superellipse torso center & radii at Three.js `z` relative to `Anchor_Outfit`. */
export function sampleCustomGlbTorso(z: number): TorsoSlice {
  const s = CUSTOM_GLB_TORSO_SLICES;
  if (z <= s[0].z) return s[0];
  if (z >= s[s.length - 1].z) return s[s.length - 1];
  for (let i = 0; i < s.length - 1; i++) {
    const a = s[i], b = s[i + 1];
    if (z >= a.z && z <= b.z) {
      const f = (z - a.z) / (b.z - a.z);
      return {
        z,
        yc: a.yc + (b.yc - a.yc) * f,
        rx: a.rx + (b.rx - a.rx) * f,
        ry: a.ry + (b.ry - a.ry) * f
      };
    }
  }
  return s[0];
}

/** Build a smooth closed-hem superellipse ring tube fitted snugly around `freya.glb`'s ribcage & belly. */
export function createFittedGlbBandGeometry(
  zStart: number,
  zEnd: number,
  pad = 0,
  steps = 16,
  radialSegs = 32
): BufferGeometry {
  const rings: { z: number; yc: number; rx: number; ry: number }[] = [];
  const edgeStart = sampleCustomGlbTorso(zStart);
  const edgeEnd = sampleCustomGlbTorso(zEnd);
  rings.push({ z: zStart, yc: edgeStart.yc, rx: Math.max(0.05, edgeStart.rx - 0.012), ry: Math.max(0.05, edgeStart.ry - 0.012) });
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const z = zStart + (zEnd - zStart) * f;
    const p = sampleCustomGlbTorso(z);
    const lip = Math.sin(Math.min(1, f / 0.14) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - f) / 0.14) * Math.PI * 0.5);
    const extra = pad * (0.45 + 0.55 * lip);
    rings.push({ z, yc: p.yc, rx: p.rx + extra, ry: p.ry + extra });
  }
  rings.push({ z: zEnd, yc: edgeEnd.yc, rx: Math.max(0.05, edgeEnd.rx - 0.012), ry: Math.max(0.05, edgeEnd.ry - 0.012) });

  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < rings.length; i++) {
    const r = rings[i];
    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const x = signedPow(Math.cos(a), SUPER_EXP) * r.rx;
      const y = r.yc + signedPow(Math.sin(a), SUPER_EXP) * r.ry;
      positions.push(x, y, r.z);
    }
  }
  const stride = radialSegs + 1;
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, d, b, b, d, c);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Build a slim cuff/stripe ring matched strictly to `freya.glb`'s superellipse contour at `z`. */
export function createFittedGlbRingGeometry(
  z: number,
  width = 0.028,
  pad = 0.008,
  radialSegs = 32
): BufferGeometry {
  return createFittedGlbBandGeometry(z - width * 0.5, z + width * 0.5, pad, 3, radialSegs);
}

