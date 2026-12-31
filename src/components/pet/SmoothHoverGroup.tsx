import { useEffect, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import type { Group } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';

const activeHoverIds = new Set<symbol>();

function syncHoverCursor() {
  document.body.style.cursor = activeHoverIds.size > 0 ? 'pointer' : 'auto';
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
 * Reusable 3D hover wrapper with silky `useFrame` scale-only pop (`1.0 -> 1.028`)
 * and flicker-free `pointer` cursor — zero lighting/emissive glow modifications.
 */
export function SmoothHoverGroup({
  name, position, baseScale = 1, interactive, scaleLift, onClick, onProgress, children
}: SmoothHoverGroupProps) {
  const groupRef = useRef<Group>(null);
  const idRef = useRef(Symbol('hoverProp'));
  const hoveredRef = useRef(false);
  const progressRef = useRef(0);
  const lastReportedRef = useRef(-1);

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
    };
  }, []);

  useFrame((_, rawDelta) => {
    const group = groupRef.current;
    if (!group) return;
    const ph = PET_LAYOUT_CONFIG.propHover;
    const dt = Math.min(rawDelta, 0.05);
    const target = interactive && hoveredRef.current ? 1 : 0;

    const k = 1 - Math.exp(-ph.lerpSpeed * dt);
    const next = progressRef.current + (target - progressRef.current) * k;
    progressRef.current = Math.abs(target - next) < 0.001 ? target : next;
    const t = progressRef.current;

    const cappedScale = Math.min(ph.maxScale, scaleLift ?? ph.maxScale);
    const mult = 1 + (cappedScale - 1) * t;
    group.scale.set(bx * mult, by * mult, bz * mult);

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
