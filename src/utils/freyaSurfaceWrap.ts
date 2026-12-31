import {
  BufferAttribute, BufferGeometry, Float32BufferAttribute, SkinnedMesh, Uint16BufferAttribute,
  Vector3, type Material, type Object3D
} from 'three';

export type BoneFilter = 'torso' | 'collar';

export interface SurfaceHit {
  point: Vector3;
  distance: number;
  weights: Float32Array;
}

export interface BindPoseSampler {
  jointCount: number;
  boneIdx: Record<string, number>;
  raycastOuter: (origin: Vector3, dir: Vector3, filter: BoneFilter, maxT?: number) => SurfaceHit | null;
  packSkin4: (weights: Float32Array, outIdx: number[], outW: number[]) => void;
}

const samplerCache = new WeakMap<SkinnedMesh, BindPoseSampler>();

/** Finds the primary body `SkinnedMesh` (`FreyaMesh`) inside a loaded GLB hierarchy. */
export function findFreyaSkinnedMesh(root: Object3D | null | undefined): SkinnedMesh | null {
  if (!root) return null;
  let found: SkinnedMesh | null = null;
  let bestCount = 0;
  root.traverse((obj) => {
    if (!(obj instanceof SkinnedMesh)) return;
    const count = obj.geometry.attributes.position?.count ?? 0;
    if (obj.name === 'FreyaMesh' || count > bestCount) {
      found = obj;
      bestCount = count;
    }
  });
  return found;
}

/**
 * Builds (and caches per `SkinnedMesh`) a fast bind-pose raycaster & bone-weight sampler
 * matching `FreyaMesh`'s exact geometry and skeleton space (`+Z` front, `+Y` up).
 */
export function getBindPoseSampler(freyaMesh: SkinnedMesh): BindPoseSampler {
  const cached = samplerCache.get(freyaMesh);
  if (cached) return cached;

  const geo = freyaMesh.geometry;
  const posAttr = geo.attributes.position as BufferAttribute;
  const siAttr = geo.attributes.skinIndex as BufferAttribute;
  const swAttr = geo.attributes.skinWeight as BufferAttribute;
  const idxAttr = geo.index;
  const bones = freyaMesh.skeleton.bones;
  const jointCount = bones.length;
  const boneIdx: Record<string, number> = {};
  for (let i = 0; i < jointCount; i++) boneIdx[bones[i].name] = i;

  const vCount = posAttr.count;
  const posArr = posAttr.array;
  const siArr = siAttr.array;
  const swArr = swAttr.array;
  const denseW = new Float32Array(vCount * jointCount);
  for (let i = 0; i < vCount; i++) {
    const base = i * 4;
    const row = i * jointCount;
    for (let k = 0; k < 4; k++) {
      const bi = Math.round(Number(siArr[base + k]));
      const bw = Number(swArr[base + k]);
      if (bi >= 0 && bi < jointCount && bw > 0) denseW[row + bi] += bw;
    }
  }

  const triCount = idxAttr ? Math.floor(idxAttr.count / 3) : Math.floor(vCount / 3);
  const tI0 = new Uint32Array(triCount);
  const tI1 = new Uint32Array(triCount);
  const tI2 = new Uint32Array(triCount);
  const tMask = new Uint8Array(triCount); // bit 0 = torso, bit 1 = collar
  const triMinZ = new Float32Array(triCount);
  const triMaxZ = new Float32Array(triCount);

  const wSum = (i0: number, i1: number, i2: number, names: string[]) => {
    let s = 0;
    for (const n of names) {
      const b = boneIdx[n];
      if (b === undefined) continue;
      s += denseW[i0 * jointCount + b] + denseW[i1 * jointCount + b] + denseW[i2 * jointCount + b];
    }
    return s / 3;
  };

  for (let t = 0; t < triCount; t++) {
    const i0 = idxAttr ? idxAttr.getX(t * 3) : t * 3;
    const i1 = idxAttr ? idxAttr.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idxAttr ? idxAttr.getX(t * 3 + 2) : t * 3 + 2;
    tI0[t] = i0; tI1[t] = i1; tI2[t] = i2;
    const z0 = Number(posArr[i0 * 3 + 2]), z1 = Number(posArr[i1 * 3 + 2]), z2 = Number(posArr[i2 * 3 + 2]);
    triMinZ[t] = Math.min(z0, z1, z2);
    triMaxZ[t] = Math.max(z0, z1, z2);

    const ear = wSum(i0, i1, i2, ['Ear_L', 'Ear_R']);
    const head = wSum(i0, i1, i2, ['Head']) + ear;
    const tail = wSum(i0, i1, i2, ['Tail', 'Tail_Mid', 'Tail_Tip']);
    const backLegs = wSum(i0, i1, i2, ['Leg_BL', 'Leg_BR', 'Paw_BL', 'Paw_BR']);
    const frontLegs = wSum(i0, i1, i2, ['Leg_FL', 'Leg_FR', 'Paw_FL', 'Paw_FR']);
    const paws = wSum(i0, i1, i2, ['Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR']);
    const trunk = wSum(i0, i1, i2, ['Body', 'Spine', 'Neck']);
    const cx = (Number(posArr[i0 * 3]) + Number(posArr[i1 * 3]) + Number(posArr[i2 * 3])) / 3;
    const cy = (Number(posArr[i0 * 3 + 1]) + Number(posArr[i1 * 3 + 1]) + Number(posArr[i2 * 3 + 1])) / 3;
    let m = 0;
    // Exclude leg tubes on outer sides while keeping solid center chest bib between front legs
    if (head < 0.5 && tail < 0.35 && backLegs < 0.4 && paws < 0.25 && (trunk >= 0.52 || (Math.abs(cx) < 0.115 && cy >= 0.38 && frontLegs < 0.65))) m |= 1;
    if (ear < 0.25 && tail < 0.3 && backLegs < 0.3 && paws < 0.3 && frontLegs < 0.35) m |= 2;
    tMask[t] = m;
  }

  // Reusable scratch vectors for zero-GC Möller-Trumbore tests
  const e1x = { v: 0 }, e1y = { v: 0 }, e1z = { v: 0 };
  const raycastOuter = (origin: Vector3, dir: Vector3, filter: BoneFilter, maxT = 0.35): SurfaceHit | null => {
    const bit = filter === 'torso' ? 1 : 2;
    const ox = origin.x, oy = origin.y, oz = origin.z;
    const dx = dir.x, dy = dir.y, dz = dir.z;
    const zLo = Math.min(oz, oz + dz * maxT) - 0.015;
    const zHi = Math.max(oz, oz + dz * maxT) + 0.015;

    let bestT = -1, bestTri = -1, bestU = 0, bestV = 0;
    for (let t = 0; t < triCount; t++) {
      if ((tMask[t] & bit) === 0 || triMaxZ[t] < zLo || triMinZ[t] > zHi) continue;
      const i0 = tI0[t] * 3, i1 = tI1[t] * 3, i2 = tI2[t] * 3;
      const v0x = Number(posArr[i0]), v0y = Number(posArr[i0 + 1]), v0z = Number(posArr[i0 + 2]);
      e1x.v = Number(posArr[i1]) - v0x; e1y.v = Number(posArr[i1 + 1]) - v0y; e1z.v = Number(posArr[i1 + 2]) - v0z;
      const e2x = Number(posArr[i2]) - v0x, e2y = Number(posArr[i2 + 1]) - v0y, e2z = Number(posArr[i2 + 2]) - v0z;

      const px = dy * e2z - dz * e2y;
      const py = dz * e2x - dx * e2z;
      const pz = dx * e2y - dy * e2x;
      const det = e1x.v * px + e1y.v * py + e1z.v * pz;
      if (Math.abs(det) < 1e-7) continue;
      const invDet = 1 / det;
      const tvx = ox - v0x, tvy = oy - v0y, tvz = oz - v0z;
      const u = (tvx * px + tvy * py + tvz * pz) * invDet;
      if (u < -1e-4 || u > 1.0001) continue;
      const qx = tvy * e1z.v - tvz * e1y.v;
      const qy = tvz * e1x.v - tvx * e1z.v;
      const qz = tvx * e1y.v - tvy * e1x.v;
      const v = (dx * qx + dy * qy + dz * qz) * invDet;
      if (v < -1e-4 || u + v > 1.0001) continue;
      const hitT = (e2x * qx + e2y * qy + e2z * qz) * invDet;
      if (hitT > 0.01 && hitT < maxT && hitT > bestT) {
        bestT = hitT; bestTri = t; bestU = u; bestV = v;
      }
    }
    if (bestTri < 0) return null;
    const bu = Math.max(0, Math.min(1, bestU));
    const bv = Math.max(0, Math.min(1, bestV));
    const bw0 = Math.max(0, 1 - bu - bv);
    const weights = new Float32Array(jointCount);
    const r0 = tI0[bestTri] * jointCount, r1 = tI1[bestTri] * jointCount, r2 = tI2[bestTri] * jointCount;
    for (let b = 0; b < jointCount; b++) {
      weights[b] = bw0 * denseW[r0 + b] + bu * denseW[r1 + b] + bv * denseW[r2 + b];
    }
    return { point: new Vector3(ox + dx * bestT, oy + dy * bestT, oz + dz * bestT), distance: bestT, weights };
  };

  const packSkin4 = (weights: Float32Array, outIdx: number[], outW: number[]) => {
    const idxs = [0, 0, 0, 0], vals = [0, 0, 0, 0];
    for (let b = 0; b < jointCount; b++) {
      const w = weights[b];
      if (w <= 0) continue;
      for (let k = 0; k < 4; k++) {
        if (w > vals[k]) {
          for (let m = 3; m > k; m--) { vals[m] = vals[m - 1]; idxs[m] = idxs[m - 1]; }
          vals[k] = w; idxs[k] = b; break;
        }
      }
    }
    const sum = vals[0] + vals[1] + vals[2] + vals[3];
    if (sum > 1e-6) {
      for (let k = 0; k < 4; k++) { outIdx.push(idxs[k]); outW.push(vals[k] / sum); }
    } else {
      const fallback = boneIdx.Spine ?? 0;
      outIdx.push(fallback, 0, 0, 0); outW.push(1, 0, 0, 0);
    }
  };

  const sampler: BindPoseSampler = { jointCount, boneIdx, raycastOuter, packSkin4 };
  samplerCache.set(freyaMesh, sampler);
  return sampler;
}

/** Attaches packed `skinIndex` and `skinWeight` attributes onto a `BufferGeometry`. */
export function applySkinAttributes(geo: BufferGeometry, skinIndices: number[], skinWeights: number[]): void {
  geo.setAttribute('skinIndex', new Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new Float32BufferAttribute(skinWeights, 4));
}

/** Creates a `SkinnedMesh` bound identically to `FreyaMesh`'s skeleton & bind matrix. */
export function createSyncedSkinnedMesh(geo: BufferGeometry, mat: Material, freyaMesh: SkinnedMesh): SkinnedMesh {
  const sm = new SkinnedMesh(geo, mat);
  sm.bind(freyaMesh.skeleton, freyaMesh.bindMatrix);
  sm.frustumCulled = false;
  sm.castShadow = false;
  sm.receiveShadow = false;
  return sm;
}

