import {
  BufferGeometry, Float32BufferAttribute, SphereGeometry, Vector3, type SkinnedMesh
} from 'three';
import { applySkinAttributes, getBindPoseSampler } from './freyaSurfaceWrap';

export interface FittedDogShirtAssets {
  shirtGeo: BufferGeometry;
  trimGeo: BufferGeometry;
  hoodGeo: BufferGeometry;
}

interface TorsoSlice {
  z: number;
  yc: number;
  rx: number;
  ry: number;
}

/** Legacy rigid slice helper preserved for any external/template consumers. */
export const CUSTOM_GLB_TORSO_SLICES: readonly TorsoSlice[] = [
  { z: -0.125, yc: -0.015, rx: 0.184, ry: 0.188 },
  { z: -0.070, yc: -0.022, rx: 0.178, ry: 0.187 },
  { z: -0.010, yc: -0.035, rx: 0.178, ry: 0.187 },
  { z: 0.050, yc: -0.048, rx: 0.188, ry: 0.194 },
  { z: 0.100, yc: -0.055, rx: 0.196, ry: 0.206 },
  { z: 0.150, yc: -0.058, rx: 0.200, ry: 0.218 },
  { z: 0.205, yc: -0.050, rx: 0.204, ry: 0.226 }
];

export function sampleCustomGlbTorso(z: number): TorsoSlice {
  const s = CUSTOM_GLB_TORSO_SLICES;
  if (z <= s[0].z) return s[0];
  if (z >= s[s.length - 1].z) return s[s.length - 1];
  for (let i = 0; i < s.length - 1; i++) {
    const a = s[i], b = s[i + 1];
    if (z >= a.z && z <= b.z) {
      const f = (z - a.z) / (b.z - a.z);
      return { z, yc: a.yc + (b.yc - a.yc) * f, rx: a.rx + (b.rx - a.rx) * f, ry: a.ry + (b.ry - a.ry) * f };
    }
  }
  return s[0];
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const shirtCache = new WeakMap<SkinnedMesh, FittedDogShirtAssets>();

/**
 * Generates (and caches per `freya.glb` `SkinnedMesh`) a silky-smooth sleeveless dog-shirt:
 * - Bridges spiky upper chest-ruff triangles with radial envelope + 14-pass Laplacian smoothing
 * - Eliminates jagged/crumpled neckline wrinkles with clean outward radial clearance (`+0.020m`..`+0.035m`)
 * - Transfers real `FreyaMesh` torso/chest/shoulder weights (stripping only ears, tail, and lower paws)
 *   so `Stand`, `Sit`, `Lay`, and `Sleep` deform smoothly 1-to-1 with zero front overlap!
 */
export function getFittedDogShirtAssets(freyaMesh: SkinnedMesh): FittedDogShirtAssets {
  const cached = shirtCache.get(freyaMesh);
  if (cached) return cached;

  const { jointCount, boneIdx, raycastOuter, packSkin4 } = getBindPoseSampler(freyaMesh);
  const NU = 34, NV = 48;
  const count = (NU + 1) * NV;
  const rawR = new Float32Array(count);
  const rad = new Float32Array(count);
  const hitOk = new Uint8Array(count);
  const pts: Vector3[] = Array.from({ length: count }, () => new Vector3());
  const mids: Vector3[] = Array.from({ length: NU + 1 }, () => new Vector3());
  const upAxs: Vector3[] = Array.from({ length: NU + 1 }, () => new Vector3());
  const nrms: Vector3[] = Array.from({ length: count }, () => new Vector3());
  const wts: Float32Array[] = Array.from({ length: count }, () => new Float32Array(jointCount));

  const xAx = new Vector3(1, 0, 0), dir = new Vector3();
  const idxOf = (iu: number, iv: number) => iu * NV + ((iv + NV) % NV);

  for (let iu = 0; iu <= NU; iu++) {
    const s = iu / NU;
    let backY: number, backZ: number, botY: number, botZ: number;
    if (s <= 0.65) {
      const u = s / 0.65;
      backY = lerp(0.785, 0.79, u);
      backZ = lerp(-0.175, 0.22, u);
      botY = lerp(0.425, 0.355, u);
      botZ = lerp(-0.015, 0.3, u);
    } else {
      const u = (s - 0.65) / 0.35;
      backY = lerp(0.79, 0.802, u);
      backZ = lerp(0.22, 0.262, u);
      botY = lerp(0.355, 0.58, Math.pow(u, 1.15));
      botZ = lerp(0.3, 0.595, Math.sin(u * Math.PI * 0.5));
    }
    const orig = mids[iu].set(0, 0.5 * (backY + botY), 0.5 * (backZ + botZ));
    const upAx = upAxs[iu].set(0, backY - botY, backZ - botZ).normalize();

    for (let iv = 0; iv < NV; iv++) {
      // iv = NV/2 sits at +pi/2 (top dead-center on back -> UV u = 0.5)
      const theta = (iv / NV) * Math.PI * 2 - Math.PI * 0.5;
      dir.copy(xAx).multiplyScalar(Math.cos(theta)).addScaledVector(upAx, Math.sin(theta));
      const k = idxOf(iu, iv);
      const hit = raycastOuter(orig, dir, 'torso', 0.38);
      if (hit) { rawR[k] = hit.distance; hitOk[k] = 1; wts[k].set(hit.weights); }
    }

    // Interpolate any missed ray cleanly from nearest hits in the same ring (zero cliff drops!)
    for (let iv = 0; iv < NV; iv++) {
      const k = idxOf(iu, iv);
      if (hitOk[k]) continue;
      let d1 = 999, d2 = 999, i1 = -1, i2 = -1;
      for (let j = 0; j < NV; j++) {
        if (!hitOk[idxOf(iu, j)]) continue;
        const d = Math.min(Math.abs(j - iv), NV - Math.abs(j - iv));
        if (d < d1) { d2 = d1; i2 = i1; d1 = d; i1 = j; }
        else if (d < d2) { d2 = d; i2 = j; }
      }
      if (i1 < 0) { rawR[k] = 0.175; wts[k][boneIdx.Spine ?? 0] = 1; }
      else if (i2 < 0) { rawR[k] = rawR[idxOf(iu, i1)]; wts[k].set(wts[idxOf(iu, i1)]); }
      else {
        const wa = d2 / Math.max(1e-4, d1 + d2), wb = 1 - wa;
        rawR[k] = wa * rawR[idxOf(iu, i1)] + wb * rawR[idxOf(iu, i2)];
        const w1 = wts[idxOf(iu, i1)], w2 = wts[idxOf(iu, i2)];
        for (let b = 0; b < jointCount; b++) wts[k][b] = wa * w1[b] + wb * w2[b];
      }
    }
  }

  // Symmetric L/R envelope + 5-tap circumferential dilation across spiky upper chest-ruff zone
  rad.set(rawR);
  for (let iu = 0; iu <= NU; iu++) {
    const row = new Float32Array(NV);
    for (let iv = 0; iv < NV; iv++) {
      const a = rad[idxOf(iu, iv)], b = rad[idxOf(iu, (NV - iv) % NV)];
      row[iv] = Math.max(a, b) * 0.65 + 0.5 * (a + b) * 0.35;
    }
    const s = iu / NU;
    const blend = s >= 0.56 ? Math.min(1, (s - 0.56) / 0.22) * 0.72 : 0;
    for (let iv = 0; iv < NV; iv++) {
      if (blend > 0) {
        let mx = row[iv];
        for (let d = -2; d <= 2; d++) mx = Math.max(mx, row[(iv + d + NV) % NV]);
        rad[idxOf(iu, iv)] = row[iv] * (1 - blend) + mx * blend;
      } else {
        rad[idxOf(iu, iv)] = row[iv];
      }
    }
  }

  // Multi-pass radial Gaussian/Laplacian smoothing (4 passes mid-body, 14 passes upper chest/neckline)
  const radNext = new Float32Array(count);
  for (let pass = 0; pass < 14; pass++) {
    radNext.set(rad);
    for (let iu = 0; iu <= NU; iu++) {
      const s = iu / NU;
      if (pass >= 4 && s < 0.48) continue;
      const strength = s >= 0.6 ? 0.55 : 0.42;
      for (let iv = 0; iv < NV; iv++) {
        let sum = rad[idxOf(iu, iv - 1)] + rad[idxOf(iu, iv + 1)], n = 2;
        if (iu > 0) { sum += rad[idxOf(iu - 1, iv)]; n++; }
        if (iu < NU) { sum += rad[idxOf(iu + 1, iv)]; n++; }
        const k = idxOf(iu, iv);
        radNext[k] = (1 - strength) * rad[k] + strength * (sum / n);
      }
    }
    rad.set(radNext);
  }

  // Radial clearance outside smooth envelope (+0.020m body, +0.028m–0.035m spiky upper chest ruff & Lay belly)
  for (let iu = 0; iu <= NU; iu++) {
    const s = iu / NU;
    const ruffW = Math.max(0, Math.min(1, (s - 0.55) / 0.3));
    const lowerChestW = s >= 0.35 && s <= 0.78 ? 1 - Math.abs((s - 0.565) / 0.215) : 0;
    for (let iv = 0; iv < NV; iv++) {
      const theta = (iv / NV) * Math.PI * 2 - Math.PI * 0.5;
      const frontW = Math.max(0, -Math.sin(theta));
      const pad = 0.02 + 0.008 * ruffW + 0.007 * ruffW * frontW + 0.005 * lowerChestW * frontW;
      const k = idxOf(iu, iv);
      rad[k] = Math.max(rad[k] + pad, rawR[k] + 0.016);
    }
  }
  // Gentle final circumferential pass so the safety floor never introduces sharp creases
  for (let pass = 0; pass < 3; pass++) {
    radNext.set(rad);
    for (let iu = 0; iu <= NU; iu++) {
      for (let iv = 0; iv < NV; iv++) {
        radNext[idxOf(iu, iv)] = 0.25 * rad[idxOf(iu, iv - 1)] + 0.5 * rad[idxOf(iu, iv)] + 0.25 * rad[idxOf(iu, iv + 1)];
      }
    }
    rad.set(radNext);
  }

  // Reconstruct silky-smooth 3D shirt points & outward vertex normals from smoothed radii
  for (let iu = 0; iu <= NU; iu++) {
    for (let iv = 0; iv < NV; iv++) {
      const theta = (iv / NV) * Math.PI * 2 - Math.PI * 0.5;
      dir.copy(xAx).multiplyScalar(Math.cos(theta)).addScaledVector(upAxs[iu], Math.sin(theta));
      pts[idxOf(iu, iv)].copy(mids[iu]).addScaledVector(dir, rad[idxOf(iu, iv)]);
    }
  }
  const du = new Vector3(), dv = new Vector3(), tmp = new Vector3();
  for (let iu = 0; iu <= NU; iu++) {
    for (let iv = 0; iv < NV; iv++) {
      const k = idxOf(iu, iv);
      du.copy(pts[idxOf(Math.min(NU, iu + 1), iv)]).sub(pts[idxOf(Math.max(0, iu - 1), iv)]);
      dv.copy(pts[idxOf(iu, iv + 1)]).sub(pts[idxOf(iu, iv - 1)]);
      const n = nrms[k].crossVectors(dv, du);
      if (n.lengthSq() > 1e-10) n.normalize();
      if (n.dot(tmp.copy(pts[k]).sub(mids[iu])) < 0) n.negate();
    }
  }

  // Keep true FreyaMesh torso/chest/shoulder weights (strips only ears, tail, and lower paws!)
  const strip = ['Ear_L', 'Ear_R', 'Tail', 'Tail_Mid', 'Tail_Tip', 'Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR']
    .map((nm) => boneIdx[nm]).filter((v): v is number => v !== undefined);
  for (let i = 0; i < count; i++) {
    for (const b of strip) wts[i][b] = 0;
    let sum = 0;
    for (let b = 0; b < jointCount; b++) sum += wts[i][b];
    if (sum < 0.01) wts[i][boneIdx.Spine ?? 0] = 1;
    else for (let b = 0; b < jointCount; b++) wts[i][b] /= sum;
  }
  for (let pass = 0; pass < 3; pass++) {
    const copy = wts.map((w) => new Float32Array(w));
    for (let iu = 0; iu <= NU; iu++) {
      for (let iv = 0; iv < NV; iv++) {
        const dst = wts[idxOf(iu, iv)], cur = copy[idxOf(iu, iv)];
        const wm = copy[idxOf(iu, iv - 1)], wp = copy[idxOf(iu, iv + 1)];
        const wu0 = iu > 0 ? copy[idxOf(iu - 1, iv)] : null;
        const wu1 = iu < NU ? copy[idxOf(iu + 1, iv)] : null;
        const cnt = 2 + (wu0 ? 1 : 0) + (wu1 ? 1 : 0);
        for (let b = 0; b < jointCount; b++) {
          dst[b] = 0.55 * cur[b] + 0.45 * ((wm[b] + wp[b] + (wu0 ? wu0[b] : 0) + (wu1 ? wu1[b] : 0)) / cnt);
        }
      }
    }
  }

  // Smooth sleeveless armhole ovals around front shoulders (protects full center chest bib |x| < 0.088)
  const ARM_CZ = 0.34, ARM_CY = 0.495, ARM_R = 0.145;
  const keptTris: [number, number, number][] = [];
  const edgeCnt = new Map<string, number>();
  const cent = new Vector3();

  for (let iu = 0; iu < NU; iu++) {
    for (let iv = 0; iv < NV; iv++) {
      const niv = (iv + 1) % NV;
      const a = iu * NV + iv, b = iu * NV + niv, c = (iu + 1) * NV + niv, d = (iu + 1) * NV + iv;
      cent.copy(pts[a]).add(pts[b]).add(pts[c]).add(pts[d]).multiplyScalar(0.25);
      if (Math.abs(cent.x) >= 0.088) {
        const dz = (cent.z - ARM_CZ) / ARM_R, dy = (cent.y - ARM_CY) / ARM_R;
        if (dz * dz + dy * dy < 1) continue;
      }
      keptTris.push([a, b, c], [a, c, d]);
      for (const [u, v] of [[a, b], [b, c], [c, a], [a, c], [c, d], [d, a]]) {
        const key = u < v ? `${u}_${v}` : `${v}_${u}`;
        edgeCnt.set(key, (edgeCnt.get(key) ?? 0) + 1);
      }
    }
  }

  // Trace & smooth closed boundary loops (neckline, hem, left & right armholes) + 8-sided ribbed tubes
  const edgeNext = new Map<number, number>();
  for (const [u, v, w] of keptTris) {
    for (const [p, q] of [[u, v], [v, w], [w, u]]) {
      const key = p < q ? `${p}_${q}` : `${q}_${p}`;
      if (edgeCnt.get(key) === 1) edgeNext.set(p, q);
    }
  }
  const visited = new Set<number>();
  const loops: number[][] = [];
  for (const start of edgeNext.keys()) {
    if (visited.has(start)) continue;
    const lp: number[] = [];
    let cur: number | undefined = start;
    while (cur !== undefined && !visited.has(cur)) { visited.add(cur); lp.push(cur); cur = edgeNext.get(cur); }
    if (lp.length >= 6) loops.push(lp);
  }

  const trimPos: number[] = [], trimIdx: number[] = [], trimSI: number[] = [], trimSW: number[] = [];
  const tang = new Vector3(), bino = new Vector3(), nCur = new Vector3(), off = new Vector3();
  const TSEGS = 8, TR = 0.0082;
  for (const lp of loops) {
    const lPts = lp.map((vi) => pts[vi].clone());
    for (let pass = 0; pass < 4; pass++) {
      const copy = lPts.map((v) => v.clone());
      for (let i = 0; i < lPts.length; i++) {
        lPts[i].copy(copy[(i - 1 + lPts.length) % lPts.length]).multiplyScalar(0.25)
          .addScaledVector(copy[i], 0.5)
          .addScaledVector(copy[(i + 1) % lPts.length], 0.25);
      }
    }
    for (let i = 0; i < lp.length; i++) pts[lp[i]].copy(lPts[i]);

    const base = trimPos.length / 3;
    for (let i = 0; i < lp.length; i++) {
      tang.copy(lPts[(i + 1) % lp.length]).sub(lPts[(i - 1 + lp.length) % lp.length]).normalize();
      nCur.copy(nrms[lp[i]]);
      bino.crossVectors(tang, nCur).normalize();
      nCur.crossVectors(bino, tang).normalize();
      for (let k = 0; k < TSEGS; k++) {
        const ang = (k / TSEGS) * Math.PI * 2;
        off.copy(lPts[i]).addScaledVector(bino, Math.cos(ang) * TR).addScaledVector(nCur, Math.sin(ang) * TR * 0.85 + 0.002);
        trimPos.push(off.x, off.y, off.z);
        packSkin4(wts[lp[i]], trimSI, trimSW);
      }
    }
    for (let i = 0; i < lp.length; i++) {
      const ni = (i + 1) % lp.length;
      for (let k = 0; k < TSEGS; k++) {
        const nk = (k + 1) % TSEGS;
        trimIdx.push(base + i * TSEGS + k, base + ni * TSEGS + k, base + ni * TSEGS + nk);
        trimIdx.push(base + i * TSEGS + k, base + ni * TSEGS + nk, base + i * TSEGS + nk);
      }
    }
  }

  const stride = NV + 1;
  const sPos: number[] = [], sUV: number[] = [], sSI: number[] = [], sSW: number[] = [], sIndices: number[] = [];
  for (let iu = 0; iu <= NU; iu++) {
    for (let iv = 0; iv <= NV; iv++) {
      const src = iu * NV + (iv % NV);
      sPos.push(pts[src].x, pts[src].y, pts[src].z);
      sUV.push(1 - iv / NV, iu / NU);
      packSkin4(wts[src], sSI, sSW);
    }
  }
  for (const [a, b, c] of keptTris) {
    const mapV = (v: number, refCol: number) => iuMap(v, refCol, NV, stride);
    const maxC = Math.max(a % NV, b % NV, c % NV);
    sIndices.push(mapV(a, maxC), mapV(b, maxC), mapV(c, maxC));
  }

  const shirtGeo = new BufferGeometry();
  shirtGeo.setAttribute('position', new Float32BufferAttribute(sPos, 3));
  shirtGeo.setAttribute('uv', new Float32BufferAttribute(sUV, 2));
  shirtGeo.setIndex(sIndices);
  shirtGeo.computeVertexNormals();
  applySkinAttributes(shirtGeo, sSI, sSW);

  const trimGeo = new BufferGeometry();
  trimGeo.setAttribute('position', new Float32BufferAttribute(trimPos, 3));
  trimGeo.setIndex(trimIdx);
  trimGeo.computeVertexNormals();
  applySkinAttributes(trimGeo, trimSI, trimSW);

  const hoodBase = new SphereGeometry(1, 18, 12);
  hoodBase.scale(0.155, 0.048, 0.095);
  hoodBase.rotateX(0.32);
  const napeIdx = idxOf(NU - 2, NV / 2);
  hoodBase.translate(0, pts[napeIdx].y + 0.014, pts[napeIdx].z - 0.032);
  const hSI: number[] = [], hSW: number[] = [];
  for (let i = 0; i < hoodBase.attributes.position.count; i++) packSkin4(wts[napeIdx], hSI, hSW);
  applySkinAttributes(hoodBase, hSI, hSW);

  const assets: FittedDogShirtAssets = { shirtGeo, trimGeo, hoodGeo: hoodBase };
  shirtCache.set(freyaMesh, assets);
  return assets;
}

function iuMap(v: number, refCol: number, nv: number, stride: number): number {
  const iu = Math.floor(v / nv), iv = v % nv;
  return iu * stride + (refCol === nv - 1 && iv === 0 ? nv : iv);
}
