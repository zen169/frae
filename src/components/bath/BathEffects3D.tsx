import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh, MeshStandardMaterial } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';

interface BathEffects3DProps {
  visible: boolean;
  showerXLocalRef: React.MutableRefObject<number>;
  isSprayingRef: React.MutableRefObject<boolean>;
  sparkleTrigger: number;
  wetShakeTrigger: number;
}

/**
 * Water spray stream straight down from the movable Showerhead's current X position,
 * tub water-line splash droplets, wet-shake flying droplets, and finish sparkle burst.
 */
export function BathEffects3D({ visible, showerXLocalRef, isSprayingRef, sparkleTrigger, wetShakeTrigger }: BathEffects3DProps) {
  const tb = BATHROOM_CONFIG.props.bathtub;
  const rail = BATHROOM_CONFIG.showerRail;
  const ws = BATHROOM_CONFIG.wetShake;
  const dropRefs = useRef<(Mesh | null)[]>([]);
  const splashRefs = useRef<(Mesh | null)[]>([]);
  const shakeRefs = useRef<(Mesh | null)[]>([]);
  const sparkleRefs = useRef<(Mesh | null)[]>([]);
  const shakeGroupRef = useRef<Group>(null);
  const sparkleGroupRef = useRef<Group>(null);
  const clockRef = useRef(0);
  const sparkleStartRef = useRef<number | null>(null);
  const shakeStartRef = useRef<number | null>(null);

  const dropSeeds = useMemo(() => Array.from({ length: BATHROOM_CONFIG.bathMode.waterDropCount }, (_, i) => {
    const ang = i * 2.399, rad = Math.sqrt((i % 9) / 8) * 0.24;
    return { rx: Math.cos(ang) * rad, rz: Math.sin(ang) * rad, phase: (i * 0.19) % 1, speed: 1.7 + (i % 4) * 0.25 };
  }), []);
  const splashSeeds = useMemo(() => Array.from({ length: 10 }, (_, i) => ({
    ang: (i / 10) * Math.PI * 2, phase: (i * 0.27) % 1, speed: 1.9 + (i % 3) * 0.35
  })), []);
  const shakeSeeds = useMemo(() => Array.from({ length: ws.dropletCount }, (_, i) => {
    const a = (i / ws.dropletCount) * Math.PI * 2 + (i % 3) * 0.35;
    const spd = ws.dropletSpeed * (0.72 + (i % 5) * 0.12);
    return { delay: (i % 7) * 0.085, y0: 0.65 + (i % 4) * 0.14, vx: Math.cos(a) * spd, vy: 0.45 + (i % 3) * 0.32, vz: Math.sin(a) * spd * 0.75, r: 0.026 + (i % 3) * 0.008 };
  }), [ws.dropletCount, ws.dropletSpeed]);
  const sparkles = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    return { vx: Math.cos(a) * (0.48 + (i % 3) * 0.16), vy: 0.35 + (i % 4) * 0.2, vz: Math.sin(a) * 0.28 + 0.14, r: 0.045 + (i % 3) * 0.014 };
  }), []);

  useEffect(() => { if (sparkleTrigger > 0) sparkleStartRef.current = clockRef.current; }, [sparkleTrigger]);
  useEffect(() => { if (wetShakeTrigger > 0) shakeStartRef.current = clockRef.current; }, [wetShakeTrigger]);

  useFrame((_, rawDelta) => {
    if (!visible) return;
    const dt = Math.min(rawDelta, 0.05), t = (clockRef.current += dt);
    const spraying = isSprayingRef.current;
    const sx = showerXLocalRef.current;
    const dropSpan = rail.yLocal - tb.waterY - 0.06;

    dropSeeds.forEach((d, idx) => {
      const m = dropRefs.current[idx]; if (!m) return;
      m.visible = spraying; if (!spraying) return;
      const u = (t * d.speed + d.phase) % 1;
      m.position.set(sx + d.rx * (0.72 + u * 0.36), rail.yLocal - 0.08 - u * dropSpan, rail.zLocal + d.rz * (0.72 + u * 0.36));
      m.scale.set(0.022, 0.15 + u * 0.04, 0.022);
    });
    splashSeeds.forEach((s, idx) => {
      const m = splashRefs.current[idx]; if (!m) return;
      m.visible = spraying; if (!spraying) return;
      const u = (t * s.speed + s.phase) % 1;
      m.position.set(sx + Math.cos(s.ang) * (0.08 + u * 0.26), tb.waterY + 0.06 + Math.sin(u * Math.PI) * 0.14, rail.zLocal + Math.sin(s.ang) * (0.08 + u * 0.22));
      m.scale.setScalar(0.032 * Math.sin(u * Math.PI));
    });
    if (shakeGroupRef.current && shakeStartRef.current !== null) {
      const elapsed = t - shakeStartRef.current;
      if (elapsed >= ws.durationSec + 0.55) { shakeStartRef.current = null; shakeGroupRef.current.visible = false; }
      else {
        shakeGroupRef.current.visible = true;
        shakeSeeds.forEach((sd, i) => {
          const m = shakeRefs.current[i]; if (!m) return;
          const age = elapsed - sd.delay;
          if (age <= 0 || age >= 0.62) { m.visible = false; return; }
          m.visible = true;
          const fade = 1 - age / 0.62;
          m.position.set(sd.vx * age, sd.y0 + sd.vy * age - 0.5 * ws.dropletGravity * age * age, sd.vz * age);
          m.scale.set(sd.r * fade, sd.r * fade * 1.35, sd.r * fade);
        });
      }
    }
    if (sparkleGroupRef.current && sparkleStartRef.current !== null) {
      const elapsed = t - sparkleStartRef.current, dur = BATHROOM_CONFIG.bathMode.sparkleHoldMs / 1000;
      if (elapsed >= dur) { sparkleStartRef.current = null; sparkleGroupRef.current.visible = false; }
      else {
        sparkleGroupRef.current.visible = true;
        const u = elapsed / dur;
        sparkles.forEach((sp, i) => {
          const m = sparkleRefs.current[i]; if (!m) return;
          m.position.set(sp.vx * u, 1.18 + sp.vy * u - 0.35 * u * u, sp.vz * u);
          m.rotation.set(t * 5 + i, t * 4, 0); m.scale.setScalar(sp.r * Math.sin(u * Math.PI) * 1.6);
          const mat = m.material as MeshStandardMaterial; if (mat) mat.opacity = Math.max(0, 1 - u * 0.9);
        });
      }
    }
  });

  if (!visible) return null;
  return (
    <group name="BathEffects3D" position={tb.position}>
      {dropSeeds.map((_, i) => (
        <mesh key={`w-${i}`} ref={(el) => { dropRefs.current[i] = el; }} visible={false}>
          <capsuleGeometry args={[0.5, 1, 4, 6]} />
          <meshBasicMaterial color={i % 3 === 0 ? '#E0F2FE' : '#7DD3FC'} transparent opacity={0.8} depthWrite={false} />
        </mesh>
      ))}
      {splashSeeds.map((_, i) => (
        <mesh key={`sp-${i}`} ref={(el) => { splashRefs.current[i] = el; }} visible={false}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color="#E0F2FE" transparent opacity={0.75} depthWrite={false} />
        </mesh>
      ))}
      <group ref={shakeGroupRef} visible={false}>
        {shakeSeeds.map((_, i) => (
          <mesh key={`sh-${i}`} ref={(el) => { shakeRefs.current[i] = el; }} visible={false}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color={i % 2 === 0 ? '#E0F2FE' : '#7DD3FC'} transparent opacity={0.88} depthWrite={false} />
          </mesh>
        ))}
      </group>
      <group ref={sparkleGroupRef} visible={false}>
        {sparkles.map((_, i) => (
          <mesh key={`s-${i}`} ref={(el) => { sparkleRefs.current[i] = el; }}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#FEF08A' : '#FFFFFF'} emissive={i % 2 === 0 ? '#FDE047' : '#BAE6FD'} emissiveIntensity={0.9} transparent opacity={1} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
