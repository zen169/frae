import { MeshStandardMaterial, type AnimationClip, type Mesh, type MeshPhysicalMaterial, type Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { FreyaNodeName } from '../types/game';

export type FreyaNodeMap = Partial<Record<FreyaNodeName, Object3D>>;

export interface LoadedCustomGlb {
  scene: Object3D;
  animations: AnimationClip[];
}

const TRACKED_NODES: readonly FreyaNodeName[] = [
  'FreyaRoot',
  'Body',
  'Spine',
  'Head',
  'HeadMesh',
  'Neck',
  'Snout',
  'Jaw',
  'Nose',
  'Tongue',
  'Eye_L',
  'Eye_R',
  'Eyelid_Upper_L',
  'Eyelid_Upper_R',
  'Eyelid_Lower_L',
  'Eyelid_Lower_R',
  'Eyebrow_L',
  'Eyebrow_R',
  'Ear_L',
  'Ear_R',
  'Anchor_Hat',
  'Anchor_Glasses',
  'Anchor_Collar',
  'Anchor_Outfit',
  'Tail',
  'Tail_Mid',
  'Tail_Tip',
  'Paw_FL',
  'Paw_FR',
  'Paw_BL',
  'Paw_BR',
  'Leg_FL',
  'Leg_FR',
  'Leg_BL',
  'Leg_BR',
  'Collar'
];

const MESH_PREFERRED_NODES = new Set<string>(['Collar', 'HeadMesh', 'Snout']);

function isBoneNode(obj: Object3D): boolean {
  return Boolean((obj as { isBone?: boolean }).isBone);
}

/** Verify first 4 bytes are ASCII "glTF" so Vite SPA HTML fallbacks never crash GLTFLoader. */
function isValidGlbHeader(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 12) return false;
  const view = new Uint8Array(buffer, 0, 4);
  return view[0] === 0x67 && view[1] === 0x6c && view[2] === 0x54 && view[3] === 0x46;
}

/**
 * Strips heavy MeshPhysicalMaterial clearcoat/sheen double-pass PBR shaders (e.g. eye clearcoat / specular)
 * by converting to clean MeshStandardMaterial while preserving maps, colors, roughness, and metalness.
 */
function stripPhysicalShaders(root: Object3D): void {
  const replaced = new Map<MeshPhysicalMaterial, MeshStandardMaterial>();
  const toDispose = new Set<MeshPhysicalMaterial>();

  const simplify = (mat: unknown): unknown => {
    const pm = mat as MeshPhysicalMaterial;
    if (!pm || !pm.isMeshPhysicalMaterial) return mat;
    const cached = replaced.get(pm);
    if (cached) return cached;
    pm.clearcoat = 0;
    pm.sheen = 0;
    const std = new MeshStandardMaterial({
      name: pm.name,
      color: pm.color.clone(),
      map: pm.map,
      emissive: pm.emissive.clone(),
      emissiveIntensity: pm.emissiveIntensity,
      emissiveMap: pm.emissiveMap,
      roughness: pm.roughness,
      roughnessMap: pm.roughnessMap,
      metalness: pm.metalness,
      metalnessMap: pm.metalnessMap,
      normalMap: pm.normalMap,
      normalScale: pm.normalScale.clone(),
      aoMap: pm.aoMap,
      aoMapIntensity: pm.aoMapIntensity,
      alphaMap: pm.alphaMap,
      transparent: pm.transparent,
      opacity: pm.opacity,
      depthWrite: pm.depthWrite,
      side: pm.side,
      vertexColors: pm.vertexColors
    });
    std.userData = { ...pm.userData };
    replaced.set(pm, std);
    toDispose.add(pm);
    return std;
  };

  root.traverse((obj) => {
    const mesh = obj as Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    if (Array.isArray(mesh.material)) {
      mesh.material = mesh.material.map((m) => simplify(m) as MeshStandardMaterial);
    } else {
      mesh.material = simplify(mesh.material) as MeshStandardMaterial;
    }
  });
  toDispose.forEach((m) => m.dispose());
}

/**
 * Safely fetches `/models/freya.glb`. Returns `{ scene, animations }` if valid, or null otherwise.
 */
export async function loadCustomGlbIfPresent(url: string): Promise<LoadedCustomGlb | null> {
  try {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) return null;
    const buffer = await res.arrayBuffer();
    if (!isValidGlbHeader(buffer)) return null;

    const loader = new GLTFLoader();
    const gltf = await loader.parseAsync(buffer, '');
    stripPhysicalShaders(gltf.scene);
    return {
      scene: gltf.scene,
      animations: gltf.animations ?? []
    };
  } catch {
    return null;
  }
}

/**
 * Collect all Blender-compatible named Mesh/Group nodes AND Armature Bones under a Freya hierarchy.
 * Prefers Bone nodes for animated joints while keeping Mesh/Group nodes for material-tinted parts.
 */
export function collectNamedNodes(root: Object3D): FreyaNodeMap {
  const map: FreyaNodeMap = {};
  const wanted = new Set<string>(TRACKED_NODES);
  root.traverse((obj) => {
    if (!obj.name || !wanted.has(obj.name)) return;
    const key = obj.name as FreyaNodeName;
    const existing = map[key];
    if (!existing) {
      map[key] = obj;
      return;
    }
    const objBone = isBoneNode(obj);
    const existingBone = isBoneNode(existing);
    if (MESH_PREFERRED_NODES.has(key)) {
      if (!objBone && existingBone) map[key] = obj;
    } else if (objBone && !existingBone) {
      map[key] = obj;
    }
  });
  return map;
}
