import { useEffect, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Color, Mesh, MeshStandardMaterial, type Group, type Object3D } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';

interface SavedMatState {
  mat: MeshStandardMaterial;
  baseEmissive: Color;
  baseIntensity: number;
}

const activeHoverIds = new Set<symbol>();
const WARM_EMISSIVE = new Color();

function syncHoverCursor() {
  document.body.style.cursor = activeHoverIds.size > 0 ? 'pointer' : 'auto';
}

function collectStandardMaterials(root: Object3D): SavedMatState[] {
  const seen = new Set<MeshStandardMaterial>();
  const saved: SavedMatState[] = [];
  root.traverse((obj) => {
    if (!(obj instanceof Mesh)) return;
    const list = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of list) {
      if (!(m instanceof MeshStandardMaterial) || m.userData?.noHoverGlow || seen.has(m)) continue;
      seen.add(m);
      saved.push({ mat: m, baseEmissive: m.emissive.clone(), baseIntensity: m.emissiveIntensity });
    }
  });
  return saved;
}

function restoreMaterials(saved: SavedMatState[]) {
  for (const entry of saved) {
    entry.mat.emissive.copy(entry.baseEmissive);
    entry.mat.emissiveIntensity = entry.baseIntensity;
  }
}

interface SmoothHoverGroupProps {
  name?: string;
  position?: [number, number, number];
  baseScale?: number | [number, number, number];
  interactive: boolean;
  scaleLift?: number;
  emissiveIntensity?: number;
  onClick?: () => void;
  onProgress?: (t: number) => void;
  children: React.ReactNode;
}

/**
 * Reusable 3D hover wrapper with silky `useFrame` lerp (`speed ~ 10`):
 * subtle uniform scale lift (capped at `1.018`), gentle warm emissive boost
 * (never alters base `material.color`), and flicker-free `pointer` cursor.
 */
export function SmoothHoverGroup({
  name, position, baseScale = 1, interactive, scaleLift, emissiveIntensity, onClick, onProgress, children
}: SmoothHoverGroupProps) {
  const groupRef = useRef<Group>(null);
  const idRef = useRef(Symbol('hoverProp'));
  const hoveredRef = useRef(false);
  const progressRef = useRef(0);
  const lastReportedRef = useRef(-1);
  const matsRef = useRef<SavedMatState[]>([]);

  const bx = Array.isArray(baseScale) ? baseScale[0] : baseScale;
  const by = Array.isArray(baseScale) ? baseScale[1] : baseScale;
  const bz = Array.isArray(baseScale) ? baseScale[2] : baseScale;

  useEffect(() => {
    if (!interactive && hoveredRef.current) {
      hoveredRef.current = false;
      activeHoverIds.delete(idRef.current);
      syncHoverCursor();
    }
  }, [interactive]);

  useEffect(() => {
    const id = idRef.current;
    return () => {
      hoveredRef.current = false;
      activeHoverIds.delete(id);
      syncHoverCursor();
      if (matsRef.current.length > 0) {
        restoreMaterials(matsRef.current);
        matsRef.current = [];
      }
    };
  }, []);

  useFrame((_, rawDelta) => {
    const group = groupRef.current;
    if (!group) return;
    const ph = PET_LAYOUT_CONFIG.propHover;
    const dt = Math.min(rawDelta, 0.05);
    const target = interactive && hoveredRef.current ? 1 : 0;

    if (target === 1 && matsRef.current.length === 0) {
      matsRef.current = collectStandardMaterials(group);
    }

    const k = 1 - Math.exp(-ph.lerpSpeed * dt);
    const next = progressRef.current + (target - progressRef.current) * k;
    progressRef.current = Math.abs(target - next) < 0.001 ? target : next;
    const t = progressRef.current;

    const cappedScale = Math.min(ph.maxScale, scaleLift ?? ph.maxScale);
    const mult = 1 + (cappedScale - 1) * t;
    group.scale.set(bx * mult, by * mult, bz * mult);

    if (matsRef.current.length > 0) {
      if (t === 0 && target === 0) {
        restoreMaterials(matsRef.current);
        matsRef.current = [];
      } else {
        const cappedEm = Math.min(ph.maxEmissive, emissiveIntensity ?? ph.emissiveIntensity);
        WARM_EMISSIVE.set(ph.emissiveColor);
        for (const entry of matsRef.current) {
          if (entry.baseIntensity === 0) {
            entry.mat.emissive.copy(WARM_EMISSIVE);
            entry.mat.emissiveIntensity = cappedEm * t;
          } else {
            entry.mat.emissive.copy(entry.baseEmissive).lerp(WARM_EMISSIVE, t);
            entry.mat.emissiveIntensity = entry.baseIntensity + cappedEm * t;
          }
        }
      }
    }

    if (onProgress && lastReportedRef.current !== t) {
      lastReportedRef.current = t;
      onProgress(t);
    }
  });

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    hoveredRef.current = true;
    activeHoverIds.add(idRef.current);
    syncHoverCursor();
  };

  const handleOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hoveredRef.current = false;
    activeHoverIds.delete(idRef.current);
    syncHoverCursor();
  };

  const handleDown = (e: ThreeEvent<PointerEvent>) => {
    if (interactive) e.stopPropagation();
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive || !onClick || e.delta > 10) return;
    e.stopPropagation();
    onClick();
  };

  return (
    <group
      ref={groupRef}
      name={name}
      position={position}
      scale={[bx, by, bz]}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onPointerDown={handleDown}
      onClick={handleClick}
    >
      {children}
    </group>
  );
}
