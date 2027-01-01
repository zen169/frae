import {
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Object3D,
  type Texture
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** Verify first 4 bytes are ASCII `"glTF"` so SPA HTML fallbacks never crash GLTFLoader. */
export function isValidGlbHeader(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 12) return false;
  const view = new Uint8Array(buffer, 0, 4);
  return view[0] === 0x67 && view[1] === 0x6c && view[2] === 0x54 && view[3] === 0x46;
}

const gltfLoader = new GLTFLoader();
const textureLoader = new TextureLoader();

const missingGlbUrls = new Set<string>();
const glbTemplateCache = new Map<string, Object3D>();
const glbInflight = new Map<string, Promise<Object3D | null>>();

const missingTextureUrls = new Set<string>();
const baseTextureCache = new Map<string, Texture>();
const textureInflight = new Map<string, Promise<Texture | null>>();

/** Downgrade expensive `MeshPhysicalMaterial` to clean `MeshStandardMaterial` for mobile 60 FPS. */
function optimizeSceneMaterials(root: Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as { isMesh?: boolean; material?: unknown };
    if (!mesh.isMesh || !mesh.material) return;
    const downgrade = (m: unknown) => {
      if (!(m instanceof MeshPhysicalMaterial)) return m;
      const std = new MeshStandardMaterial({
        name: m.name,
        color: m.color,
        map: m.map,
        normalMap: m.normalMap,
        roughnessMap: m.roughnessMap,
        metalnessMap: m.metalnessMap,
        emissive: m.emissive,
        emissiveIntensity: m.emissiveIntensity,
        roughness: m.roughness,
        metalness: m.metalness,
        transparent: m.transparent,
        opacity: m.opacity,
        side: m.side
      });
      m.dispose();
      return std;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(downgrade) : downgrade(mesh.material);
  });
}

/**
 * Safely fetches & caches an optional `.glb` asset with `"glTF"` magic-byte verification.
 * Returns a fresh cloned `Object3D` per caller, or `null` silently if missing/invalid.
 */
export async function loadOptionalGlb(url: string | null | undefined, label = 'CustomAsset'): Promise<Object3D | null> {
  if (!url) return null;
  if (missingGlbUrls.has(url)) return null;
  const cached = glbTemplateCache.get(url);
  if (cached) return cached.clone(true);

  let task = glbInflight.get(url);
  if (!task) {
    task = (async () => {
      try {
        const res = await fetch(url, { cache: 'no-cache' });
        if (!res.ok) { missingGlbUrls.add(url); return null; }
        const buffer = await res.arrayBuffer();
        if (!isValidGlbHeader(buffer)) { missingGlbUrls.add(url); return null; }
        const gltf = await gltfLoader.parseAsync(buffer, '');
        gltf.scene.name = gltf.scene.name || label;
        optimizeSceneMaterials(gltf.scene);
        glbTemplateCache.set(url, gltf.scene);
        return gltf.scene;
      } catch {
        missingGlbUrls.add(url);
        return null;
      } finally {
        glbInflight.delete(url);
      }
    })();
    glbInflight.set(url, task);
  }
  const tpl = await task;
  return tpl ? tpl.clone(true) : null;
}

/** Disposes geometries, cloned materials, and optionally textures on a scene instance. */
export function disposeObject3D(root: Object3D, disposeTextures = false): void {
  root.traverse((obj) => {
    const mesh = obj as { geometry?: { dispose?: () => void }; material?: unknown };
    mesh.geometry?.dispose?.();
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const m of mats) {
      const rec = m as Record<string, { dispose?: () => void } | undefined> & { dispose?: () => void };
      if (disposeTextures) {
        rec.map?.dispose?.();
        rec.normalMap?.dispose?.();
        rec.roughnessMap?.dispose?.();
        rec.metalnessMap?.dispose?.();
      }
      rec.dispose?.();
    }
  });
}

/**
 * Safely fetches & caches a seamless PNG/JPG texture with `RepeatWrapping` + `SRGBColorSpace`.
 * Returns a lightweight cloned `Texture` sharing the cached image source so per-mesh `repeat` never collides.
 */
export async function loadOptionalTexture(
  url: string | null | undefined,
  repeat: readonly [number, number] = [1, 1]
): Promise<Texture | null> {
  if (!url || missingTextureUrls.has(url)) return null;

  let base = baseTextureCache.get(url) ?? null;
  if (!base) {
    let task = textureInflight.get(url);
    if (!task) {
      task = new Promise<Texture | null>((resolve) => {
        textureLoader.load(
          url,
          (tex) => {
            tex.colorSpace = SRGBColorSpace;
            tex.wrapS = RepeatWrapping;
            tex.wrapT = RepeatWrapping;
            tex.needsUpdate = true;
            baseTextureCache.set(url, tex);
            textureInflight.delete(url);
            resolve(tex);
          },
          undefined,
          () => {
            missingTextureUrls.add(url);
            textureInflight.delete(url);
            resolve(null);
          }
        );
      });
      textureInflight.set(url, task);
    }
    base = await task;
  }
  if (!base) return null;

  const clone = base.clone();
  clone.colorSpace = SRGBColorSpace;
  clone.wrapS = RepeatWrapping;
  clone.wrapT = RepeatWrapping;
  clone.repeat.set(repeat[0], repeat[1]);
  clone.needsUpdate = true;
  return clone;
}

/** Synchronously returns a cloned `Object3D` when already cached, or `null`. */
export function getCachedGlbClone(url: string | null | undefined): Object3D | null {
  if (!url) return null;
  const cached = glbTemplateCache.get(url);
  return cached ? cached.clone(true) : null;
}

const preloadedBatches = new Set<string>();

/** Quietly preloads & caches a list of `.glb` URLs in parallel (deduped across mounts). */
export async function preloadGlbUrls(urls: readonly (string | null | undefined)[], batchKey?: string): Promise<void> {
  if (batchKey && preloadedBatches.has(batchKey)) return;
  const unique = Array.from(new Set(urls.filter((u): u is string => Boolean(u))));
  if (unique.length === 0) return;
  if (batchKey) preloadedBatches.add(batchKey);
  await Promise.allSettled(unique.map((u) => loadOptionalGlb(u)));
}

/** Recursively assigns `renderOrder` (and optional `depthTest`) on every mesh inside an object. */
export function setObjectRenderOrder(root: Object3D, order: number, depthTest?: boolean): void {
  root.traverse((obj) => {
    const mesh = obj as { isMesh?: boolean; renderOrder?: number; material?: unknown };
    if (!mesh.isMesh) return;
    mesh.renderOrder = order;
    if (depthTest !== undefined && mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const mat = m as { depthTest?: boolean; needsUpdate?: boolean };
        if (mat.depthTest !== depthTest) {
          mat.depthTest = depthTest;
          mat.needsUpdate = true;
        }
      }
    }
  });
}

/** Clears cached asset misses (useful in dev HMR after dropping new `.glb`/`.png` files). */
export function resetCustomAssetCaches(): void {
  missingGlbUrls.clear();
  missingTextureUrls.clear();
  preloadedBatches.clear();
}

