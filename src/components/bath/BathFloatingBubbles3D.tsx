import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, MeshStandardMaterial, type Mesh, type Vector3 } from 'three';
import { BATHROOM_CONFIG, type SoapDef } from '../../config/bathroomConfig';
import { SHARED_FOAM_GEO, SOAP_COLORS } from '../../utils/bathFoamHelpers';
import type { ActiveSoapDragRef } from '../../hooks/useBathSession';

export type BubbleBurstFn = (worldPos: Vector3, soapId: SoapDef['id'], count?: number) => void;

interface BubbleParticle {
  active: boolean; age: number; life: number; x0: number; y0: number; z0: number; vy: number; radius: number; phase: number;
}

interface BathFloatingBubbles3DProps {
  visible: boolean;
  sessionEpoch: number;
  isBeingSoapedRef: React.MutableRefObject<boolean>;
  soapDragRef: React.MutableRefObject<ActiveSoapDragRef | null>;
  activeFoamCountRef: React.MutableRefObject<number>;
  ambientColorRef: React.MutableRefObject<Color>;
  bubbleBurstRef: React.MutableRefObject<BubbleBurstFn | null>;
}

const WHITE = new Color('#FFFFFF');

/**
 * Pooled 3D floating soap bubble particles rising around Freya while scrubbing,
 * wearing plenty of foam (`activeFoamCount >= 8`), or re-soaping with a new color burst.
 * Reuses `SHARED_FOAM_GEO` with zero GC allocations in `useFrame`.
 */
export function BathFloatingBubbles3D({
  visible, sessionEpoch, isBeingSoapedRef, soapDragRef, activeFoamCountRef, ambientColorRef, bubbleBurstRef
}: BathFloatingBubbles3DProps) {
  const fb = BATHROOM_CONFIG.floatingBubbles;
  const origin = BATHROOM_CONFIG.props.bathFreyaPos;
  const meshRefs = useRef<(Mesh | null)[]>([]);
  const spawnTimerRef = useRef(0);
  const particlesRef = useRef<BubbleParticle[]>(
    Array.from({ length: fb.count }, () => ({ active: false, age: 0, life: 1, x0: 0, y0: 0, z0: 0, vy: 0.4, radius: 0.04, phase: 0 }))
  );

  const materials = useMemo(
    () => Array.from({ length: fb.count }, () => new MeshStandardMaterial({
      color: '#FFFFFF', emissive: '#FDE8F3', emissiveIntensity: 0.28, roughness: 0.14, metalness: 0.08,
      transparent: true, opacity: 0, depthWrite: false
    })),
    [fb.count]
  );

  useEffect(() => () => { materials.forEach((m) => m.dispose()); }, [materials]);

  useEffect(() => {
    const parts = particlesRef.current;
    const allocSlot = (): number => {
      let oldestIdx = 0, oldestRatio = -1;
      for (let i = 0; i < parts.length; i++) {
        if (!parts[i].active) return i;
        const ratio = parts[i].age / parts[i].life;
        if (ratio > oldestRatio) { oldestRatio = ratio; oldestIdx = i; }
      }
      return oldestIdx;
    };
    const spawnAt = (x: number, y: number, z: number, tint: Color, speedMult: number) => {
      const idx = allocSlot();
      const p = parts[idx];
      p.active = true; p.age = 0;
      p.life = fb.minLifeSec + Math.random() * (fb.maxLifeSec - fb.minLifeSec);
      p.x0 = x; p.y0 = y; p.z0 = z;
      p.vy = (fb.minRiseSpeed + Math.random() * (fb.maxRiseSpeed - fb.minRiseSpeed)) * speedMult;
      p.radius = fb.minRadius + Math.random() * (fb.maxRadius - fb.minRadius);
      p.phase = Math.random() * Math.PI * 2;
      const mat = materials[idx];
      mat.color.copy(tint).lerp(WHITE, fb.whiteTintMix);
      mat.emissive.copy(tint);
    };
    bubbleBurstRef.current = (worldPos, soapId, count = fb.reSoapBurstCount) => {
      const tint = SOAP_COLORS[soapId].foam;
      for (let k = 0; k < count; k++) {
        spawnAt(
          worldPos.x + (Math.random() * 2 - 1) * fb.burstSpreadXY,
          worldPos.y + (Math.random() * 2 - 1) * fb.burstSpreadXY * 0.75,
          worldPos.z + Math.random() * fb.burstSpreadZ,
          tint, 1.15
        );
      }
    };
    return () => { bubbleBurstRef.current = null; };
  }, [bubbleBurstRef, fb, materials]);

  useEffect(() => {
    const parts = particlesRef.current;
    for (let i = 0; i < parts.length; i++) {
      parts[i].active = false;
      const m = meshRefs.current[i];
      if (m) m.visible = false;
    }
    spawnTimerRef.current = 0;
  }, [sessionEpoch, visible]);

  useFrame((_, rawDelta) => {
    if (!visible) return;
    const dt = Math.min(rawDelta, 0.05);
    const parts = particlesRef.current;
    const scrubbing = isBeingSoapedRef.current;
    const wantAmbient = !scrubbing && activeFoamCountRef.current >= fb.minActiveFoamForAmbient;

    if (scrubbing || wantAmbient) {
      spawnTimerRef.current -= dt;
      if (spawnTimerRef.current <= 0) {
        spawnTimerRef.current = (scrubbing ? fb.spawnIntervalScrubSec : fb.spawnIntervalAmbientSec) * (0.75 + Math.random() * 0.5);
        for (let i = 0; i < parts.length; i++) {
          if (parts[i].active) continue;
          const p = parts[i];
          p.active = true; p.age = 0;
          p.life = fb.minLifeSec + Math.random() * (fb.maxLifeSec - fb.minLifeSec);
          p.x0 = origin[0] + (Math.random() * 2 - 1) * fb.spawnHalfX;
          p.y0 = fb.spawnMinY + Math.random() * (fb.spawnMaxY - fb.spawnMinY);
          p.z0 = origin[2] + fb.spawnMinZ + Math.random() * (fb.spawnMaxZ - fb.spawnMinZ);
          p.vy = fb.minRiseSpeed + Math.random() * (fb.maxRiseSpeed - fb.minRiseSpeed);
          p.radius = fb.minRadius + Math.random() * (fb.maxRadius - fb.minRadius);
          p.phase = Math.random() * Math.PI * 2;
          const src = soapDragRef.current?.active ? SOAP_COLORS[soapDragRef.current.soap.id].foam : ambientColorRef.current;
          materials[i].color.copy(src).lerp(WHITE, fb.whiteTintMix);
          materials[i].emissive.copy(src);
          break;
        }
      }
    } else spawnTimerRef.current = 0;

    for (let i = 0; i < parts.length; i++) {
      const p = parts[i], m = meshRefs.current[i];
      if (!m) continue;
      if (!p.active) { m.visible = false; continue; }
      p.age += dt;
      if (p.age >= p.life) { p.active = false; m.visible = false; continue; }
      const u = p.age / p.life;
      const inK = Math.min(1, u / 0.14);
      const popIn = 1 - Math.pow(1 - inK, 3);
      const outK = u > 0.84 ? (u - 0.84) / 0.16 : 0;
      m.position.set(p.x0 + Math.sin(p.age * fb.swayFreq + p.phase) * fb.swayAmp, p.y0 + p.vy * p.age, p.z0);
      m.scale.setScalar(Math.max(0.001, p.radius * popIn * (1 + outK * 0.28)));
      materials[i].opacity = fb.baseOpacity * inK * (1 - outK);
      m.visible = true;
    }
  });

  if (!visible) return null;
  return (
    <group name="BathFloatingBubbles3D">
      {materials.map((mat, i) => (
        <mesh key={i} ref={(el) => { meshRefs.current[i] = el; }} visible={false} geometry={SHARED_FOAM_GEO} material={mat} userData={{ ignoreSoapRaycast: true }} />
      ))}
    </group>
  );
}
