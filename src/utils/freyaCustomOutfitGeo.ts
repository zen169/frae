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
 * Generates (and caches per `freya.glb` `SkinnedMesh`) a real sleeveless dog-shirt mesh:
 * - Wraps forward across the full chest bib between both front legs (zero leg-wing flaps!)
 * - Stops cleanly below the raised cotton collar so her gold tag rests visibly on chest fluff
 * - Transfers real `FreyaMesh` torso/chest/shoulder weights (stripping only ears/tail/paws)
 *   so `Stand`, `Sit`, `Lay`, and `Sleep` deform 1-to-1 with zero front overlap or droop!
 */
export function getFittedDogShirtAssets(freyaMesh: SkinnedMesh): FittedDogShirtAssets {
  const cached = shirtCache.get(freyaMesh);
  if (cached) return cached;

  const { jointCount, boneIdx, raycastOuter, packSkin4 } = getBindPoseSampler(freyaMesh);
  const NU = 34, NV = 48;
  const count = (NU + 1) * NV;
  const pts: Vector3[] = Array.from({ length: count }, () => new Vector3());
  const mids: Vector3[] = Array.from({ length: NU + 1 }, () => new Vector3());
  const nrms: Vector3[] = Array.from({ length: count }, () => new Vector3());
  const wts: Float32Array[] = Array.from({ length: count }, () => new Float32Array(jointCount));

  const xAx = new Vector3(1, 0, 0), upAx = new Vector3(), dir = new Vector3();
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
      // Full upward chest bib sweep terminating cleanly beneath her collar & gold tag
      botY = lerp(0.355, 0.58, Math.pow(u, 1.15));
      botZ = lerp(0.3, 0.595, Math.sin(u * Math.PI * 0.5));
    }
    const orig = mids[iu].set(0, 0.5 * (backY + botY), 0.5 * (backZ + botZ));
    upAx.set(0, backY - botY, backZ - botZ).normalize();

    for (let iv = 0; iv < NV; iv++) {
      // Shift angle so iv = NV/2 sits at +pi/2 (top dead-center on back -> UV u = 0.5)
      const theta = (iv / NV) * Math.PI * 2 - Math.PI * 0.5;
      dir.copy(xAx).multiplyScalar(Math.cos(theta)).addScaledVector(upAx, Math.sin(theta));
      const k = idxOf(iu, iv);
      const hit = raycastOuter(orig, dir, 'torso', 0.36);
      if (hit) { pts[k].copy(hit.point); wts[k].set(hit.weights); }
      else {
        pts[k].copy(orig).addScaledVector(dir, Math.abs(Math.cos(theta)) > 0.5 ? 0.165 : 0.185);
        wts[k][boneIdx.Spine ?? 0] = 1;
      }
    }
  }

  // Smooth fabric surface gently over fur fluff (3 passes)
  for (let pass = 0; pass < 3; pass++) {
    const next = pts.map((v) => v.clone());
    const avg = new Vector3();
    for (let iu = 0; iu <= NU; iu++) {
      for (let iv = 0; iv < NV; iv++) {
        let n = 2;
        avg.copy(pts[idxOf(iu, iv - 1)]).add(pts[idxOf(iu, iv + 1)]);
        if (iu > 0) { avg.add(pts[idxOf(iu - 1, iv)]); n++; }
        if (iu < NU) { avg.add(pts[idxOf(iu + 1, iv)]); n++; }
        next[idxOf(iu, iv)].copy(pts[idxOf(iu, iv)]).multiplyScalar(0.55).addScaledVector(avg, 0.45 / n);
      }
    }
    for (let i = 0; i < count; i++) pts[i].copy(next[i]);
  }

  // Outward unit normals & snug chest-safe clearance (+0.019m body, +0.016m extra on front chest)
  const du = new Vector3(), dv = new Vector3(), tmp = new Vector3();
  for (let iu = 0; iu <= NU; iu++) {
    for (let iv = 0; iv < NV; iv++) {
      const k = idxOf(iu, iv);
      du.copy(pts[idxOf(Math.min(NU, iu + 1), iv)]).sub(pts[idxOf(Math.max(0, iu - 1), iv)]);
      dv.copy(pts[idxOf(iu, iv + 1)]).sub(pts[idxOf(iu, iv - 1)]);
      const n = nrms[k].crossVectors(dv, du);
      if (n.lengthSq() > 1e-10) n.normalize();
      if (n.dot(tmp.copy(pts[k]).sub(mids[iu])) < 0) n.negate();
      const chestT = Math.max(0, Math.min(1, (pts[k].z - 0.16) / 0.3));
      pts[k].addScaledVector(n, 0.019 + 0.016 * chestT);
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
  for (let pass = 0; pass < 2; pass++) {
    const copy = wts.map((w) => new Float32Array(w));
    for (let iu = 0; iu <= NU; iu++) {
      for (let iv = 0; iv < NV; iv++) {
        const dst = wts[idxOf(iu, iv)];
        const cur = copy[idxOf(iu, iv)];
        const wm = copy[idxOf(iu, iv - 1)], wp = copy[idxOf(iu, iv + 1)];
        const wu0 = iu > 0 ? copy[idxOf(iu - 1, iv)] : null;
        const wu1 = iu < NU ? copy[idxOf(iu + 1, iv)] : null;
        const cnt = 2 + (wu0 ? 1 : 0) + (wu1 ? 1 : 0);
        for (let b = 0; b < jointCount; b++) {
          dst[b] = 0.65 * cur[b] + 0.35 * ((wm[b] + wp[b] + (wu0 ? wu0[b] : 0) + (wu1 ? wu1[b] : 0)) / cnt);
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

  // Trace & smooth closed boundary loops (neckline, hem, left & right armholes) + ribbed binding tubes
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
    while (cur !== undefined && !visited.has(cur)) {
      visited.add(cur); lp.push(cur); cur = edgeNext.get(cur);
    }
    if (lp.length >= 6) loops.push(lp);
  }

  const trimPos: number[] = [], trimIdx: number[] = [], trimSI: number[] = [], trimSW: number[] = [];
  const tang = new Vector3(), bino = new Vector3(), nCur = new Vector3(), off = new Vector3();
  const TSEGS = 6, TR = 0.008;
  for (const lp of loops) {
    const lPts = lp.map((vi) => pts[vi].clone());
    for (let pass = 0; pass < 3; pass++) {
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
        off.copy(lPts[i]).addScaledVector(bino, Math.cos(ang) * TR).addScaledVector(nCur, Math.sin(ang) * TR * 0.9 + 0.002);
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
    const mapV = (v: number, refCol: number) => {
      const iu = Math.floor(v / NV), iv = v % NV;
      return iu * stride + (refCol === NV - 1 && iv === 0 ? NV : iv);
    };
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
