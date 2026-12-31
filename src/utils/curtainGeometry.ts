import { BufferGeometry, Float32BufferAttribute } from 'three';

/**
 * Generates a sculpted multi-fold pleated curtain drape panel (`DoubleSide`).
 * Gathers inward around a tie-back waist near the lower third (`t = 0.64`) and
 * flares softly past the sill, with subtle crest/valley vertex colors for cozy depth.
 */
export function createPleatedCurtainGeo(
  side: 'left' | 'right',
  width: number,
  height: number,
  innerEdgeX: number
): BufferGeometry {
  const segU = 24;
  const segV = 20;
  const dir = side === 'left' ? -1 : 1; // +dir points toward the outer wall side
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const t = iv / segV; // 0 = top rod rings, 1 = bottom hem
    const y = -t * height;
    const pinch = Math.exp(-Math.pow((t - 0.63) / 0.165, 2));
    const lowerFlare = Math.max(0, t - 0.63) / 0.37;

    // Inner edge opens gracefully near the tie-back waist, then gently flares out below the sill
    const curInnerX = innerEdgeX + dir * (0.21 * pinch + 0.04 * (1 - pinch) * Math.min(1, t * 1.4) - 0.075 * lowerFlare);
    const curOuterX = innerEdgeX + dir * (width + 0.03 * t + 0.055 * lowerFlare - 0.04 * pinch);

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU; // 0 = inner edge (facing glass), 1 = outer edge
      const x = curInnerX + (curOuterX - curInnerX) * u;
      const pleatPhase = u * Math.PI * 2 * 3.5;
      const wave = Math.sin(pleatPhase);
      const amp = (0.042 + 0.022 * t) * (1 - 0.25 * pinch);
      const bow = 0.03 * Math.sin(u * Math.PI) * (1 - 0.45 * pinch);
      const z = wave * amp + bow;
      const hemScallop = wave * 0.014 * t * t;

      positions.push(x, y + hemScallop, z);
      uvs.push(u, 1 - t);

      // Soft vertex shading: deeper folds slightly dimmer, crests brighter (multiplied by tint color)
      const shade = 0.8 + (wave * 0.5 + 0.5) * 0.24 - 0.06 * pinch * (1 - Math.abs(wave));
      colors.push(shade, shade * 0.99, shade * 0.98);
    }
  }

  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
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
  geo.computeVertexNormals();
  return geo;
}

/** Gently curved tie-back ribbon wrapping the front of a gathered pleated curtain waist. */
export function createTieBackBandGeo(
  side: 'left' | 'right',
  width: number,
  height: number,
  innerEdgeX: number
): BufferGeometry {
  const segU = 18;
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
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const x = curInnerX + (curOuterX - curInnerX) * u;
      // Curve smoothly in front of every pleat crest and tuck neatly around both sides
      const edgeTuck = (u < 0.08 || u > 0.92) ? -0.038 : 0;
      const wrapZ = 0.046 + 0.034 * Math.sin(u * Math.PI) + edgeTuck;
      positions.push(x, yCenter + dy, wrapZ);
      uvs.push(u, 1 - r);
    }
  }
  const stride = segU + 1;
  for (let iu = 0; iu < segU; iu++) {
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
