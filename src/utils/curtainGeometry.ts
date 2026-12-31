import { BufferGeometry, Float32BufferAttribute } from 'three';

const SEG_U = 24;
const SEG_V = 20;
const TIE_SEG_U = 18;
const CLOSED_INNER_X = 0.008;
const CLOSED_OUTER_X = 0.72;

/**
 * Updates vertex positions & fold shading of a pleated curtain panel in-place (zero GC)
 * for smooth open (`progress = 0`, gathered with tie-back waist) <-> closed (`progress = 1`,
 * straight hanging pleats meeting cleanly at `x = 0`).
 */
export function updatePleatedCurtainGeo(
  geo: BufferGeometry,
  side: 'left' | 'right',
  width: number,
  height: number,
  openInnerEdgeX: number,
  closeProgress: number
): void {
  const p = Math.max(0, Math.min(1, closeProgress));
  const dir = side === 'left' ? -1 : 1; // +dir points toward outer wall edge
  const posAttr = geo.attributes.position as Float32BufferAttribute;
  const colAttr = geo.attributes.color as Float32BufferAttribute;
  const pos = posAttr.array as Float32Array;
  const col = colAttr.array as Float32Array;

  let idx = 0;
  for (let iv = 0; iv <= SEG_V; iv++) {
    const t = iv / SEG_V; // 0 = top rod rings, 1 = bottom hem
    const y = -t * height;
    const rawPinch = Math.exp(-Math.pow((t - 0.63) / 0.165, 2));
    const pinch = rawPinch * (1 - p);

    const openIn = openInnerEdgeX + dir * (0.21 * rawPinch + 0.04 * (1 - rawPinch) * Math.min(1, t * 1.4) - 0.075 * (Math.max(0, t - 0.63) / 0.37));
    const closedIn = dir * CLOSED_INNER_X;
    const curInnerX = openIn + (closedIn - openIn) * p;

    const openOut = openInnerEdgeX + dir * (width + 0.03 * t + 0.055 * (Math.max(0, t - 0.63) / 0.37) - 0.04 * rawPinch);
    const closedOut = dir * CLOSED_OUTER_X;
    const curOuterX = openOut + (closedOut - openOut) * p;

    for (let iu = 0; iu <= SEG_U; iu++) {
      const u = iu / SEG_U; // 0 = inner center edge, 1 = outer edge
      const x = curInnerX + (curOuterX - curInnerX) * u;
      const pleatPhase = u * Math.PI * 2 * (3.5 + p * 1.0);
      const wave = Math.sin(pleatPhase);
      const amp = ((0.042 + 0.022 * t) * (1 - 0.25 * pinch)) * (1 - p * 0.26);
      const bow = 0.03 * Math.sin(u * Math.PI) * (1 - 0.45 * pinch) * (1 - p * 0.65);
      const z = wave * amp + bow;
      const hemScallop = wave * 0.014 * t * t * (1 - p * 0.35);

      pos[idx] = x;
      pos[idx + 1] = y + hemScallop;
      pos[idx + 2] = z;

      const shade = 0.8 + (wave * 0.5 + 0.5) * 0.24 - 0.06 * pinch * (1 - Math.abs(wave));
      col[idx] = shade;
      col[idx + 1] = shade * 0.99;
      col[idx + 2] = shade * 0.98;
      idx += 3;
    }
  }
  posAttr.needsUpdate = true;
  colAttr.needsUpdate = true;
  geo.computeVertexNormals();
}

/**
 * Generates a sculpted multi-fold pleated curtain drape panel (`DoubleSide`).
 * Supports smooth animated open/closed transitions via `updatePleatedCurtainGeo`.
 */
export function createPleatedCurtainGeo(
  side: 'left' | 'right',
  width: number,
  height: number,
  innerEdgeX: number,
  initialCloseProgress = 0
): BufferGeometry {
  const count = (SEG_U + 1) * (SEG_V + 1);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= SEG_V; iv++) {
    const t = iv / SEG_V;
    for (let iu = 0; iu <= SEG_U; iu++) {
      uvs.push(iu / SEG_U, 1 - t);
    }
  }

  const stride = SEG_U + 1;
  for (let iv = 0; iv < SEG_V; iv++) {
    for (let iu = 0; iu < SEG_U; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  updatePleatedCurtainGeo(geo, side, width, height, innerEdgeX, initialCloseProgress);
  return geo;
}

/** Returns top hanging-ring X positions interpolated cleanly between open and closed drapes. */
export function computeCurtainRingX(
  side: 'left' | 'right',
  index: number,
  total: number,
  width: number,
  openInnerEdgeX: number,
  closeProgress: number
): number {
  const p = Math.max(0, Math.min(1, closeProgress));
  const dir = side === 'left' ? -1 : 1;
  const f = total <= 1 ? 0 : index / (total - 1);
  const openIn = openInnerEdgeX;
  const openOut = openInnerEdgeX + dir * (width - 0.04);
  const closedIn = dir * 0.06;
  const closedOut = dir * (CLOSED_OUTER_X - 0.04);
  const x0 = openIn + (closedIn - openIn) * p;
  const x1 = openOut + (closedOut - openOut) * p;
  return x0 + (x1 - x0) * f;
}

/** Gently curved tie-back ribbon wrapping the front of a gathered pleated curtain waist. */
export function createTieBackBandGeo(
  side: 'left' | 'right',
  width: number,
  height: number,
  innerEdgeX: number
): BufferGeometry {
  const bandH = 0.056;
  const t = 0.63;
  const yCenter = -t * height;
  const dir = side === 'left' ? -1 : 1;
  const curInnerX = innerEdgeX + dir * 0.21;
  const curOuterX = innerEdgeX + dir * (width - 0.02);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let r = 0; r <= 1; r++) {
    const dy = (r === 0 ? 0.5 : -0.5) * bandH;
    for (let iu = 0; iu <= TIE_SEG_U; iu++) {
      const u = iu / TIE_SEG_U;
      const x = curInnerX + (curOuterX - curInnerX) * u;
      const edgeTuck = (u < 0.08 || u > 0.92) ? -0.038 : 0;
      const wrapZ = 0.046 + 0.034 * Math.sin(u * Math.PI) + edgeTuck;
      positions.push(x, yCenter + dy, wrapZ);
      uvs.push(u, 1 - r);
    }
  }
  const stride = TIE_SEG_U + 1;
  for (let iu = 0; iu < TIE_SEG_U; iu++) {
    const a = iu, b = a + 1, c = a + stride, d = c + 1;
    indices.push(a, c, b, b, c, d);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
