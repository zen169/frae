import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Matrix4, Quaternion,
  TorusGeometry, Vector3, type SkinnedMesh
} from 'three';
import { applySkinAttributes, getBindPoseSampler } from './freyaSurfaceWrap';

export interface FlatCollarAssets {
  strapGeo: BufferGeometry;
  metalGeo: BufferGeometry;
  tagGeo: BufferGeometry;
}

const collarCache = new WeakMap<SkinnedMesh, FlatCollarAssets>();

/** Merges simple static geometries weighted rigidly to the `Neck` bone. */
function mergeWeighted(geos: BufferGeometry[], skinIdx4: number[], skinW4: number[]): BufferGeometry {
  const pos: number[] = [], norm: number[] = [], indices: number[] = [], sIdx: number[] = [], sW: number[] = [];
  let base = 0;
  for (const g of geos) {
    const p = g.attributes.position as Float32BufferAttribute;
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.normal as Float32BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      norm.push(n.getX(i), n.getY(i), n.getZ(i));
      sIdx.push(skinIdx4[0], skinIdx4[1], skinIdx4[2], skinIdx4[3]);
      sW.push(skinW4[0], skinW4[1], skinW4[2], skinW4[3]);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) indices.push(base + g.index.getX(i));
    else for (let i = 0; i < p.count; i++) indices.push(base + i);
    base += p.count;
    g.dispose();
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new Float32BufferAttribute(norm, 3));
  out.setIndex(indices);
  applySkinAttributes(out, sIdx, sW);
  return out;
}

/**
 * Generates (and caches) a higher, gentler-sloped flat cotton collar (`0.044m` × `0.011m`)
 * seated around `freya.glb`'s upper throat right under her chin, leaving clean fluffy gap
 * above the smooth dog-shirt neckline across `Stand`, `Sit`, `Lay`, and `Sleep`.
 */
export function getFlatCollarAssets(freyaMesh: SkinnedMesh): FlatCollarAssets {
  const cached = collarCache.get(freyaMesh);
  if (cached) return cached;

  const { boneIdx, raycastOuter } = getBindPoseSampler(freyaMesh);
  const neckBone = boneIdx.Neck ?? 0;
  const neckIdx4 = [neckBone, 0, 0, 0];
  const neckW4 = [1, 0, 0, 0];

  // Higher center & gentler tilt (`0.28 rad` / ~16°) lifts the front strap & tag comfortably under her chin!
  const collarC = new Vector3(0, 0.84, 0.422);
  const tilt = 0.28;
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  const xAx = new Vector3(1, 0, 0);
  const uAx = new Vector3(0, -st, ct);
  const nAx = new Vector3(0, ct, st);

  const SEGS = 48;
  const STRAP_H = 0.044;
  const STRAP_T = 0.011;
  const radii = new Float32Array(SEGS);
  const hitOk = new Uint8Array(SEGS);
  const orig = new Vector3(), dir = new Vector3();
  const heights = [-STRAP_H * 0.4, 0, STRAP_H * 0.35];

  for (let i = 0; i < SEGS; i++) {
    const ang = (i / SEGS) * Math.PI * 2;
    dir.copy(xAx).multiplyScalar(Math.cos(ang)).addScaledVector(uAx, Math.sin(ang));
    let rMax = 0, got = 0;
    for (const dh of heights) {
      orig.copy(collarC).addScaledVector(nAx, dh);
      const hit = raycastOuter(orig, dir, 'collar', 0.28);
      if (hit) { got = 1; if (hit.distance > rMax) rMax = hit.distance; }
    }
    radii[i] = got ? rMax : 0.16;
    hitOk[i] = got;
  }

  // Smooth circular interpolation for any missed rays so the strap stays silky oval
  for (let i = 0; i < SEGS; i++) {
    if (hitOk[i]) continue;
    let wSum = 0, rSum = 0;
    for (let j = 0; j < SEGS; j++) {
      if (!hitOk[j]) continue;
      const d = Math.min(Math.abs(j - i), SEGS - Math.abs(j - i));
      const w = 1 / Math.max(0.5, d * d);
      wSum += w; rSum += radii[j] * w;
    }
    if (wSum > 0) radii[i] = rSum / wSum;
  }

  for (let pass = 0; pass < 4; pass++) {
    const next = new Float32Array(SEGS);
    for (let i = 0; i < SEGS; i++) {
      const s = 0.25 * radii[(i - 1 + SEGS) % SEGS] + 0.5 * radii[i] + 0.25 * radii[(i + 1) % SEGS];
      next[i] = Math.max(radii[i] * 0.995, s);
    }
    radii.set(next);
  }
  for (let i = 0; i < SEGS; i++) {
    const frontBoost = Math.max(0, Math.sin((i / SEGS) * Math.PI * 2));
    radii[i] += 0.008 + 0.005 * frontBoost;
  }
  for (let pass = 0; pass < 3; pass++) {
    const next = new Float32Array(SEGS);
    for (let i = 0; i < SEGS; i++) {
      next[i] = 0.25 * radii[(i - 1 + SEGS) % SEGS] + 0.5 * radii[i] + 0.25 * radii[(i + 1) % SEGS];
    }
    radii.set(next);
  }

  // Soft beveled flat cotton strap cross-section
  const bev = 0.0022;
  const prof: [number, number][] = [
    [0.001, -STRAP_H * 0.5 + bev],
    [STRAP_T - bev, -STRAP_H * 0.5],
    [STRAP_T, -STRAP_H * 0.5 + bev],
    [STRAP_T, STRAP_H * 0.5 - bev],
    [STRAP_T - bev, STRAP_H * 0.5],
    [0.001, STRAP_H * 0.5 - bev]
  ];
  const M = prof.length;
  const sPos: number[] = [], sIndices: number[] = [], sIdx: number[] = [], sW: number[] = [];
  const pt = new Vector3();

  for (let i = 0; i < SEGS; i++) {
    const ang = (i / SEGS) * Math.PI * 2;
    dir.copy(xAx).multiplyScalar(Math.cos(ang)).addScaledVector(uAx, Math.sin(ang));
    for (const [dr, dh] of prof) {
      pt.copy(collarC).addScaledVector(dir, radii[i] + dr).addScaledVector(nAx, dh);
      sPos.push(pt.x, pt.y, pt.z);
      sIdx.push(neckIdx4[0], 0, 0, 0);
      sW.push(1, 0, 0, 0);
    }
  }
  for (let i = 0; i < SEGS; i++) {
    const ni = (i + 1) % SEGS;
    for (let k = 0; k < M; k++) {
      const nk = (k + 1) % M;
      const a = i * M + k, b = i * M + nk, c = ni * M + nk, d = ni * M + k;
      sIndices.push(a, b, c, a, c, d);
    }
  }
  const strapGeo = new BufferGeometry();
  strapGeo.setAttribute('position', new Float32BufferAttribute(sPos, 3));
  strapGeo.setIndex(sIndices);
  strapGeo.computeVertexNormals();
  applySkinAttributes(strapGeo, sIdx, sW);

  // Front D-ring, jump ring, and gleaming vertical gold tag resting cleanly under her chin above the shirt
  const frontI = Math.round(SEGS * 0.25);
  const fPt = collarC.clone()
    .addScaledVector(uAx, radii[frontI] + STRAP_T + 0.005)
    .addScaledVector(nAx, -STRAP_H * 0.5 - 0.002);

  const dRing = new TorusGeometry(0.013, 0.0034, 8, 16);
  dRing.translate(fPt.x, fPt.y, fPt.z + 0.006);

  const jRing = new TorusGeometry(0.01, 0.003, 8, 14);
  jRing.rotateY(Math.PI / 2);
  jRing.translate(fPt.x, fPt.y - 0.015, fPt.z + 0.009);

  // Neat side metal buckle + keeper tucked cleanly on her side-neck (never poking up at the back nape!)
  const bkI = Math.round(SEGS * 0.9);
  const bkAng = (bkI / SEGS) * Math.PI * 2;
  const bkDir = xAx.clone().multiplyScalar(Math.cos(bkAng)).addScaledVector(uAx, Math.sin(bkAng));
  const bkTang = new Vector3().crossVectors(nAx, bkDir).normalize();
  const bkQ = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(bkTang, nAx, bkDir));
  const bkPt = collarC.clone().addScaledVector(bkDir, radii[bkI] + STRAP_T + 0.004);

  const buckleGeo = new BoxGeometry(0.038, STRAP_H + 0.008, 0.01);
  buckleGeo.applyQuaternion(bkQ);
  buckleGeo.translate(bkPt.x, bkPt.y, bkPt.z);

  const keeperPt = collarC.clone().addScaledVector(bkDir, radii[bkI] + STRAP_T + 0.003).addScaledVector(bkTang, 0.042);
  const keeperGeo = new BoxGeometry(0.012, STRAP_H + 0.007, 0.01);
  keeperGeo.applyQuaternion(bkQ);
  keeperGeo.translate(keeperPt.x, keeperPt.y, keeperPt.z);

  const metalGeo = mergeWeighted([dRing, jRing, buckleGeo, keeperGeo], neckIdx4, neckW4);

  const tagRaw = new CylinderGeometry(0.028, 0.028, 0.008, 24);
  tagRaw.rotateX(Math.PI / 2 - 0.12);
  tagRaw.translate(fPt.x, fPt.y - 0.042, fPt.z + 0.011);
  const tagGeo = mergeWeighted([tagRaw], neckIdx4, neckW4);

  const assets: FlatCollarAssets = { strapGeo, metalGeo, tagGeo };
  collarCache.set(freyaMesh, assets);
  return assets;
}
