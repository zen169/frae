import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, MeshStandardMaterial, type Mesh } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import { SHARED_FOAM_GEO, SOAP_COLORS } from '../../utils/bathFoamHelpers';
import type { ActiveSoapDragRef } from '../../hooks/useBathSession';

interface BubbleParticle {
  active: boolean;
  age: number;
  life: number;
  x0: number;
  y0: number;
  z0: number;
  vy: number;
  radius: number;
  phase: number;
}

interface BathFloatingBubbles3DProps {
  visible: boolean;
  sessionEpoch: number;
  isBeingSoapedRef: React.MutableRefObject<boolean>;
  soapDragRef: React.MutableRefObject<ActiveSoapDragRef | null>;
  activeFoamCountRef: React.MutableRefObject<number>;
  ambientColorRef: React.MutableRefObject<Color>;
}

const WHITE = new Color('#FFFFFF');

/**
 * Lightweight pooled 3D floating soap bubble particles rising around Freya while
 * actively scrubbing or wearing plenty of foam (`activeFoamCount >= 8`).
 * Reuses the single `SHARED_FOAM_GEO` with zero GC allocations in `useFrame`.
 */
export function BathFloatingBubbles3D({
  visible, sessionEpoch, isBeingSoapedRef, soapDragRef, activeFoamCountRef, ambientColorRef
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
      color: '#FFFFFF',
      emissive: '#FDE8F3',
      emissiveIntensity: 0.28,
      roughness: 0.14,
      metalness: 0.08,
      transparent: true,
      opacity: 0,
      depthWrite: false
    })),
    [fb.count]
  );

  useEffect(() => () => { materials.forEach((m) => m.dispose()); }, [materials]);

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
        spawnTimerRef.current = scrubbing
          ? fb.spawnIntervalScrubSec * (0.75 + Math.random() * 0.5)
          : fb.spawnIntervalAmbientSec * (0.75 + Math.random() * 0.5);
        for (let i = 0; i < parts.length; i++) {
          if (parts[i].active) continue;
          const p = parts[i];
          p.active = true;
          p.age = 0;
          p.life = fb.minLifeSec + Math.random() * (fb.maxLifeSec - fb.minLifeSec);
          p.x0 = origin[0] + (Math.random() * 2 - 1) * fb.spawnHalfX;
          p.y0 = fb.spawnMinY + Math.random() * (fb.spawnMaxY - fb.spawnMinY);
          p.z0 = origin[2] + fb.spawnMinZ + Math.random() * (fb.spawnMaxZ - fb.spawnMinZ);
          p.vy = fb.minRiseSpeed + Math.random() * (fb.maxRiseSpeed - fb.minRiseSpeed);
          p.radius = fb.minRadius + Math.random() * (fb.maxRadius - fb.minRadius);
          p.phase = Math.random() * Math.PI * 2;
          const mat = materials[i];
          const src = soapDragRef.current?.active ? SOAP_COLORS[soapDragRef.current.soap.id].foam : ambientColorRef.current;
          mat.color.copy(src).lerp(WHITE, fb.whiteTintMix);
          mat.emissive.copy(src);
          break;
        }
      }
    } else spawnTimerRef.current = 0;

    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const m = meshRefs.current[i];
      if (!m) continue;
      if (!p.active) { m.visible = false; continue; }
      p.age += dt;
      if (p.age >= p.life) { p.active = false; m.visible = false; continue; }
      const u = p.age / p.life;
      const inK = Math.min(1, u / 0.14);
      const popIn = 1 - Math.pow(1 - inK, 3);
      const outK = u > 0.84 ? (u - 0.84) / 0.16 : 0;
      const scale = p.radius * popIn * (1 + outK * 0.28);
      m.position.set(p.x0 + Math.sin(p.age * fb.swayFreq + p.phase) * fb.swayAmp, p.y0 + p.vy * p.age, p.z0);
      m.scale.setScalar(Math.max(0.001, scale));
      materials[i].opacity = fb.baseOpacity * inK * (1 - outK);
      m.visible = true;
    }
  });

  if (!visible) return null;
  return (
    <group name="BathFloatingBubbles3D">
      {materials.map((mat, i) => (
        <mesh
          key={i}
          ref={(el) => { meshRefs.current[i] = el; }}
          visible={false}
          geometry={SHARED_FOAM_GEO}
          material={mat}
          userData={{ ignoreSoapRaycast: true }}
        />
      ))}
    </group>
  );
}

