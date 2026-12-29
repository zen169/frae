import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Vector3 } from 'three';

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

export interface LoftSample {
  pos: Vector3;
  rx: number;
  ry: number;
  right: Vector3;
  up: Vector3;
  t: number;
}

/**
 * Right-handed lofted mesh with guaranteed outward normals when `right × up = +tangent`.
 * Triangle winding `(a, d, b), (b, d, c)` maps `(+a_tan) × (+tangent)` outward.
 */
export function buildLoftAlongCurve(
  samples: LoftSample[],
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

/** Shared horizontal puppy torso profile so outfits & chest ruff stay 100% locked to the body. */
const TORSO_PTS = [
  [-0.35, 0.025, 0.004, 0.004], [-0.325, 0.022, 0.108, 0.1], [-0.24, 0.015, 0.174, 0.16],
  [-0.1, 0.024, 0.146, 0.14], [0.08, 0.004, 0.168, 0.166], [0.22, -0.004, 0.176, 0.178],
  [0.315, 0.006, 0.122, 0.122], [0.348, 0.014, 0.004, 0.004]
];
const TORSO_R_CURVE = new CatmullRomCurve3(TORSO_PTS.map(([, , rx, ry]) => new Vector3(rx, ry, 0)));
const TORSO_Z_CURVE = new CatmullRomCurve3(TORSO_PTS.map(([z, cy]) => new Vector3(0, cy, z)));

export function sampleTorsoProfile(t: number): { pos: Vector3; rx: number; ry: number } {
  const pr = TORSO_R_CURVE.getPoint(clamp01(t));
  const pz = TORSO_Z_CURVE.getPoint(clamp01(t));
  return { pos: pz, rx: Math.max(0.003, pr.x), ry: Math.max(0.003, pr.y) };
}

/** Seamless horizontal puppy torso (deep chest, tucked waist, rounded hips, feathered cream belly). */
export function createTorsoGeometry(furHex: string, creamHex: string): BufferGeometry {
  const right = new Vector3(1, 0, 0), up = new Vector3(0, 1, 0);
  const samples = Array.from({ length: 30 }, (_, i) => {
    const t = i / 29, { pos, rx, ry } = sampleTorsoProfile(t);
    return { pos, rx, ry, right, up, t };
  });
  return buildLoftAlongCurve(samples, 30, (_x, y, z, a) => {
    const chestClimb = smoothstep(0.05, 0.27, z) * 0.56;
    const tuftWave = Math.sin(z * 16) * 0.04;
    return 1 - smoothstep(-0.56 + chestClimb + tuftWave, -0.04 + chestClimb + tuftWave, Math.sin(a) - (y < -0.1 ? 0.12 : 0));
  }, furHex, creamHex);
}

/** Smoothly capped vertical loft so leg ends NEVER expose hollow flat cylinder rims during sit/lay. */
function appendRoundedCaps(samples: LoftSample[], topDir: Vector3, botDir: Vector3): LoftSample[] {
  const top = samples[0], bot = samples[samples.length - 1];
  const topCap: LoftSample[] = [], botCap: LoftSample[] = [];
  for (let k = 3; k >= 1; k--) {
    const ang = (k / 3) * (Math.PI * 0.5), c = Math.max(0.04, Math.cos(ang)), s = Math.sin(ang);
    const capH = Math.min(top.rx, top.ry) * 0.85;
    topCap.push({ pos: top.pos.clone().addScaledVector(topDir, s * capH), rx: top.rx * c, ry: top.ry * c, right: top.right, up: top.up, t: 0 });
  }
  for (let k = 1; k <= 3; k++) {
    const ang = (k / 3) * (Math.PI * 0.5), c = Math.max(0.04, Math.cos(ang)), s = Math.sin(ang);
    const capH = Math.min(bot.rx, bot.ry) * 0.72;
    botCap.push({ pos: bot.pos.clone().addScaledVector(botDir, s * capH), rx: bot.rx * c, ry: bot.ry * c, right: bot.right, up: bot.up, t: 1 });
  }
  return [...topCap, ...samples, ...botCap];
}

/** Tilted sculpted neck joining chest to head with cream throat & white nape stripe. */
export function createNeckGeometry(furHex: string, creamHex: string): BufferGeometry {
  const curve = new CatmullRomCurve3([new Vector3(0, -0.055, -0.04), new Vector3(0, 0.09, 0.04), new Vector3(0, 0.23, 0.11)]);
  const right = new Vector3(1, 0, 0);
  const core = Array.from({ length: 16 }, (_, i) => {
    const t = i / 15, r = 0.152 - t * 0.036;
    const up = new Vector3().crossVectors(curve.getTangent(t), right).normalize();
    return { pos: curve.getPoint(t), rx: r * 0.96, ry: r * 1.04, right, up, t };
  });
  const samples = appendRoundedCaps(core, curve.getTangent(0).negate(), curve.getTangent(1));
  return buildLoftAlongCurve(samples, 24, (x, _y, _z, a) => {
    const frontCream = smoothstep(0.28, 0.72, -Math.sin(a));
    const napeStripe = smoothstep(0.54, 0.84, Math.sin(a)) * (1 - smoothstep(0.04, 0.092, Math.abs(x)));
    return Math.max(frontCream, napeStripe);
  }, furHex, creamHex);
}

/** Sweeping fluffy curved puppy tail pivoted at rump (0,0,0), golden base feathered to cream tip. */
export function createTailGeometry(furHex: string, creamHex: string): BufferGeometry {
  const curve = new CatmullRomCurve3([
    new Vector3(0, 0, 0.035), new Vector3(0, 0.015, -0.095), new Vector3(0, 0.088, -0.22),
    new Vector3(0, 0.22, -0.275), new Vector3(0, 0.35, -0.22), new Vector3(0, 0.42, -0.128)
  ]);
  const right = new Vector3(1, 0, 0);
  const samples = Array.from({ length: 24 }, (_, i) => {
    const t = i / 23, up = new Vector3().crossVectors(curve.getTangent(t), right).normalize();
    const swell = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const r = Math.max(0.004, 0.046 * (1 - t * 0.84) + swell * 0.072);
    return { pos: curve.getPoint(t), rx: r * 0.92, ry: r * 1.12, right, up, t };
  });
  return buildLoftAlongCurve(samples, 20, (_x, _y, _z, a, t) => smoothstep(0.42 + Math.sin(a * 4) * 0.05, 0.62 + Math.sin(a * 4) * 0.05, t), furHex, creamHex);
}

function buildVerticalLimb(spec: { top: Vector3; bot: Vector3; rTopX: number; rTopZ: number; rBotX: number; rBotZ: number; midZ?: number; creamStart: number; creamEnd: number }, furHex: string, creamHex: string): BufferGeometry {
  const curve = new CatmullRomCurve3([spec.top, spec.top.clone().lerp(spec.bot, 0.5).add(new Vector3(0, 0, spec.midZ ?? 0)), spec.bot]);
  const right = new Vector3(1, 0, 0), forward = new Vector3(0, 0, 1);
  const core = Array.from({ length: 14 }, (_, i) => {
    const t = i / 13;
    return { pos: curve.getPoint(t), rx: spec.rTopX + (spec.rBotX - spec.rTopX) * t, ry: spec.rTopZ + (spec.rBotZ - spec.rTopZ) * t, right, up: forward, t };
  });
  const samples = appendRoundedCaps(core, curve.getTangent(0).negate(), curve.getTangent(1));
  return buildLoftAlongCurve(samples, 18, (_x, _y, _z, a, t) => smoothstep(spec.creamStart + Math.sin(a * 2) * 0.05, spec.creamEnd, t), furHex, creamHex);
}

export const createFrontUpperLegGeo = (fur: string, cream: string) =>
  buildVerticalLimb({ top: new Vector3(0, 0.035, 0), bot: new Vector3(0, -0.225, 0), rTopX: 0.088, rTopZ: 0.095, rBotX: 0.058, rBotZ: 0.062, creamStart: 0.72, creamEnd: 0.96 }, fur, cream);

export const createBackThighGeo = (fur: string, cream: string) =>
  buildVerticalLimb({ top: new Vector3(0, 0.045, 0.025), bot: new Vector3(0, -0.255, -0.065), rTopX: 0.096, rTopZ: 0.132, rBotX: 0.056, rBotZ: 0.064, midZ: -0.012, creamStart: 0.68, creamEnd: 0.94 }, fur, cream);

export const createLowerLegGeo = (cream: string) =>
  buildVerticalLimb({ top: new Vector3(0, 0.012, 0), bot: new Vector3(0, -0.195, 0.008), rTopX: 0.055, rTopZ: 0.058, rBotX: 0.044, rBotZ: 0.046, creamStart: 0, creamEnd: 0.01 }, cream, cream);

export const createEarGeometry = (side: -1 | 1): BufferGeometry => {
  const curve = new CatmullRomCurve3([
    new Vector3(0, 0, 0), new Vector3(side * 0.075, 0.048, 0.012),
    new Vector3(side * 0.145, -0.005, 0.04), new Vector3(side * 0.172, -0.088, 0.064)
  ]);
  const zAxis = new Vector3(0, 0, 1);
  const samples = Array.from({ length: 16 }, (_, i) => {
    const t = i / 15, width = new Vector3().crossVectors(zAxis, curve.getTangent(t)).normalize();
    return { pos: curve.getPoint(t), rx: Math.max(0.005, (0.078 + Math.sin(t * Math.PI) * 0.036) * (1 - t * 0.6)), ry: 0.024 * (1 - t * 0.42), right: width, up: zAxis, t };
  });
  return buildLoftAlongCurve(samples, 16, () => 0, '#FFFFFF', '#FFFFFF');
};
