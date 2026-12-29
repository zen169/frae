import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Vector3 } from 'three';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (e0: number, e1: number, x: number) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };

/**
 * Right-handed lofted mesh with guaranteed outward normals when `right × up = +tangent`.
 * Triangle winding `(a, d, b), (b, d, c)` maps `(+a_tan) × (+tangent)` outward.
 */
function buildLoftAlongCurve(
  samples: { pos: Vector3; rx: number; ry: number; right: Vector3; up: Vector3; t: number }[],
  radialSegs: number,
  colorFn: (x: number, y: number, z: number, angle: number, t: number) => number,
  furHex: string,
  creamHex: string
): BufferGeometry {
  const fur = new Color(furHex), cream = new Color(creamHex), tmp = new Color();
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const px = s.pos.x + s.right.x * ca * s.rx + s.up.x * sa * s.ry;
      const py = s.pos.y + s.right.y * ca * s.rx + s.up.y * sa * s.ry;
      const pz = s.pos.z + s.right.z * ca * s.rx + s.up.z * sa * s.ry;
      positions.push(px, py, pz);
      tmp.copy(fur).lerp(cream, clamp01(colorFn(px, py, pz, a, s.t)));
      colors.push(tmp.r, tmp.g, tmp.b);
    }
  }
  const stride = radialSegs + 1;
  for (let i = 0; i < samples.length - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j, b = a + stride, c = b + 1, d = a + 1;
      indices.push(a, d, b, b, d, c);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Seamless horizontal puppy torso (deep chest, tucked waist, rounded hips, feathered cream belly). */
export function createTorsoGeometry(furHex: string, creamHex: string): BufferGeometry {
  const pts = [
    [-0.35, 0.025, 0.004, 0.004], [-0.325, 0.022, 0.105, 0.098], [-0.24, 0.015, 0.172, 0.158],
    [-0.1, 0.024, 0.145, 0.138], [0.08, 0.004, 0.166, 0.164], [0.22, -0.004, 0.174, 0.176],
    [0.315, 0.006, 0.118, 0.118], [0.348, 0.014, 0.004, 0.004]
  ];
  const rCurve = new CatmullRomCurve3(pts.map(([, , rx, ry, ]) => new Vector3(rx, ry, 0)));
  const zCurve = new CatmullRomCurve3(pts.map(([z, cy]) => new Vector3(0, cy, z)));
  const right = new Vector3(1, 0, 0), up = new Vector3(0, 1, 0);
  const samples = Array.from({ length: 28 }, (_, i) => {
    const t = i / 27, pr = rCurve.getPoint(t), pz = zCurve.getPoint(t);
    return { pos: pz, rx: Math.max(0.003, pr.x), ry: Math.max(0.003, pr.y), right, up, t };
  });
  return buildLoftAlongCurve(samples, 28, (_x, y, z, a) => {
    const chestClimb = smoothstep(0.04, 0.27, z) * 0.56;
    const tuftWave = Math.sin(z * 18) * 0.06;
    return 1 - smoothstep(-0.56 + chestClimb + tuftWave, -0.05 + chestClimb + tuftWave, Math.sin(a) - (y < -0.1 ? 0.12 : 0));
  }, furHex, creamHex);
}

/** Tilted sculpted neck joining chest to head with cream throat & white nape stripe. */
export function createNeckGeometry(furHex: string, creamHex: string): BufferGeometry {
  const curve = new CatmullRomCurve3([new Vector3(0, -0.03, -0.025), new Vector3(0, 0.095, 0.045), new Vector3(0, 0.22, 0.11)]);
  const right = new Vector3(1, 0, 0);
  const samples = Array.from({ length: 15 }, (_, i) => {
    const t = i / 14, r = 0.148 - t * 0.034;
    const up = new Vector3().crossVectors(curve.getTangent(t), right).normalize();
    return { pos: curve.getPoint(t), rx: r * 0.96, ry: r * 1.04, right, up, t };
  });
  return buildLoftAlongCurve(samples, 22, (x, _y, _z, a) => {
    const frontCream = smoothstep(0.28, 0.72, -Math.sin(a));
    const napeStripe = smoothstep(0.52, 0.84, Math.sin(a)) * (1 - smoothstep(0.04, 0.095, Math.abs(x)));
    return Math.max(frontCream, napeStripe);
  }, furHex, creamHex);
}

/** Sweeping fluffy curved puppy tail pivoted at rump (0,0,0), golden base feathered to cream tip. */
export function createTailGeometry(furHex: string, creamHex: string): BufferGeometry {
  const curve = new CatmullRomCurve3([
    new Vector3(0, 0, 0.025), new Vector3(0, 0.015, -0.1), new Vector3(0, 0.085, -0.225),
    new Vector3(0, 0.22, -0.275), new Vector3(0, 0.355, -0.225), new Vector3(0, 0.425, -0.135)
  ]);
  const right = new Vector3(1, 0, 0);
  const samples = Array.from({ length: 22 }, (_, i) => {
    const t = i / 21, up = new Vector3().crossVectors(curve.getTangent(t), right).normalize();
    const r = Math.max(0.004, 0.045 * (1 - t * 0.85) + Math.sin(Math.pow(t, 0.75) * Math.PI) * 0.068);
    return { pos: curve.getPoint(t), rx: r * 0.9, ry: r * 1.12, right, up, t };
  });
  return buildLoftAlongCurve(samples, 18, (_x, _y, _z, a, t) => smoothstep(0.42 + Math.sin(a * 4) * 0.06, 0.62 + Math.sin(a * 4) * 0.06, t), furHex, creamHex);
}

function buildVerticalLimb(spec: { top: Vector3; bot: Vector3; rTopX: number; rTopZ: number; rBotX: number; rBotZ: number; midZ?: number; creamStart: number; creamEnd: number }, furHex: string, creamHex: string): BufferGeometry {
  const curve = new CatmullRomCurve3([spec.top, spec.top.clone().lerp(spec.bot, 0.5).add(new Vector3(0, 0, spec.midZ ?? 0)), spec.bot]);
  const right = new Vector3(1, 0, 0), forward = new Vector3(0, 0, 1);
  const samples = Array.from({ length: 14 }, (_, i) => {
    const t = i / 13;
    return { pos: curve.getPoint(t), rx: spec.rTopX + (spec.rBotX - spec.rTopX) * t, ry: spec.rTopZ + (spec.rBotZ - spec.rTopZ) * t, right, up: forward, t };
  });
  return buildLoftAlongCurve(samples, 16, (_x, _y, _z, a, t) => smoothstep(spec.creamStart + Math.sin(a * 2) * 0.06, spec.creamEnd, t), furHex, creamHex);
}

export const createFrontUpperLegGeo = (fur: string, cream: string) =>
  buildVerticalLimb({ top: new Vector3(0, 0.04, 0), bot: new Vector3(0, -0.23, 0), rTopX: 0.088, rTopZ: 0.095, rBotX: 0.058, rBotZ: 0.062, creamStart: 0.72, creamEnd: 0.96 }, fur, cream);

export const createBackThighGeo = (fur: string, cream: string) =>
  buildVerticalLimb({ top: new Vector3(0, 0.06, 0.02), bot: new Vector3(0, -0.268, -0.08), rTopX: 0.092, rTopZ: 0.132, rBotX: 0.055, rBotZ: 0.064, midZ: -0.015, creamStart: 0.68, creamEnd: 0.94 }, fur, cream);

export const createLowerLegGeo = (cream: string) =>
  buildVerticalLimb({ top: new Vector3(0, 0.028, 0), bot: new Vector3(0, -0.195, 0.008), rTopX: 0.056, rTopZ: 0.058, rBotX: 0.044, rBotZ: 0.046, creamStart: 0, creamEnd: 0.01 }, cream, cream);

export const createEarGeometry = (side: -1 | 1): BufferGeometry => {
  const curve = new CatmullRomCurve3([
    new Vector3(0, 0, 0), new Vector3(side * 0.075, 0.048, 0.012),
    new Vector3(side * 0.145, -0.005, 0.042), new Vector3(side * 0.175, -0.09, 0.068)
  ]);
  const zAxis = new Vector3(0, 0, 1);
  const samples = Array.from({ length: 14 }, (_, i) => {
    const t = i / 13, width = new Vector3().crossVectors(zAxis, curve.getTangent(t)).normalize();
    return { pos: curve.getPoint(t), rx: Math.max(0.006, (0.078 + Math.sin(t * Math.PI) * 0.036) * (1 - t * 0.62)), ry: 0.024 * (1 - t * 0.45), right: width, up: zAxis, t };
  });
  return buildLoftAlongCurve(samples, 14, () => 0, '#FFFFFF', '#FFFFFF');
};
