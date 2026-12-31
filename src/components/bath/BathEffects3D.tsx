import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CapsuleGeometry, MeshBasicMaterial, SphereGeometry, type Group, type Mesh } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';

interface BathEffects3DProps {
  visible: boolean;
  showerXLocalRef: React.MutableRefObject<number>;
  isSprayingRef: React.MutableRefObject<boolean>;
  dropSplashTrigger: number;
  wetShakeTrigger: number;
}

// Shared geometries & materials for pure 3D water splashing droplets (zero per-particle allocs, zero sparkles).
const DROP_GEO = new CapsuleGeometry(0.5, 1, 4, 6);
const DROP_MATS = [
  new MeshBasicMaterial({ color: '#E0F2FE', transparent: true, opacity: 0.82, depthWrite: false }),
  new MeshBasicMaterial({ color: '#7DD3FC', transparent: true, opacity: 0.82, depthWrite: false })
] as const;
const DROPLET_GEO = new SphereGeometry(1, 8, 6);
const SPLASH_MAT = new MeshBasicMaterial({ color: '#E0F2FE', transparent: true, opacity: 0.78, depthWrite: false });
const SHAKE_MATS = [
  new MeshBasicMaterial({ color: '#E0F2FE', transparent: true, opacity: 0.88, depthWrite: false }),
  new MeshBasicMaterial({ color: '#7DD3FC', transparent: true, opacity: 0.88, depthWrite: false })
] as const;

/**
 * Pure 3D water effects for Bath Mode (zero stars/sparkles/2D clutter):
 * - Tub drop splash droplet crown when Freya plops into the water
 * - Showerhead stream & tub surface splash droplets while spraying
 * - Post-shower wet-shake flying water droplets
 */
export function BathEffects3D({ visible, showerXLocalRef, isSprayingRef, dropSplashTrigger, wetShakeTrigger }: BathEffects3DProps) {
  const tb = BATHROOM_CONFIG.props.bathtub;
  const rail = BATHROOM_CONFIG.showerRail;
  const ws = BATHROOM_CONFIG.wetShake;
  const dropRefs = useRef<(Mesh | null)[]>([]);
  const splashRefs = useRef<(Mesh | null)[]>([]);
  const tubSplashRefs = useRef<(Mesh | null)[]>([]);
  const shakeRefs = useRef<(Mesh | null)[]>([]);
  const tubSplashGroupRef = useRef<Group>(null);
  const shakeGroupRef = useRef<Group>(null);
  const clockRef = useRef(0);
  const tubSplashStartRef = useRef<number | null>(null);
  const shakeStartRef = useRef<number | null>(null);

  const dropSeeds = useMemo(() => Array.from({ length: BATHROOM_CONFIG.bathMode.waterDropCount }, (_, i) => {
    const ang = i * 2.399, rad = Math.sqrt((i % 9) / 8) * rail.streamSpreadRadius;
    return { rx: Math.cos(ang) * rad, rz: Math.sin(ang) * rad, phase: (i * 0.19) % 1, speed: 1.7 + (i % 4) * 0.25 };
  }), [rail.streamSpreadRadius]);
  const splashSeeds = useMemo(() => Array.from({ length: 10 }, (_, i) => ({
    ang: (i / 10) * Math.PI * 2, phase: (i * 0.27) % 1, speed: 1.9 + (i % 3) * 0.35
  })), []);
  const tubSplashSeeds = useMemo(() => Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2 + (i % 3) * 0.18;
    const rad0 = 0.26 + (i % 3) * 0.08;
    const spd = 0.95 + (i % 4) * 0.22;
    return { x0: Math.cos(a) * rad0, z0: Math.sin(a) * rad0 * 0.72 - 0.16, vx: Math.cos(a) * spd, vy: 1.55 + (i % 3) * 0.32, vz: Math.sin(a) * spd * 0.72, r: 0.036 + (i % 3) * 0.01 };
  }), []);
  const shakeSeeds = useMemo(() => Array.from({ length: ws.dropletCount }, (_, i) => {
    const a = (i / ws.dropletCount) * Math.PI * 2 + (i % 3) * 0.35;
    const spd = ws.dropletSpeed * (0.72 + (i % 5) * 0.12);
    return { delay: (i % 7) * 0.085, y0: 0.65 + (i % 4) * 0.14, vx: Math.cos(a) * spd, vy: 0.45 + (i % 3) * 0.32, vz: Math.sin(a) * spd * 0.75, r: 0.026 + (i % 3) * 0.008 };
  }), [ws.dropletCount, ws.dropletSpeed]);

  useEffect(() => { if (dropSplashTrigger > 0) tubSplashStartRef.current = clockRef.current; }, [dropSplashTrigger]);
  useEffect(() => { if (wetShakeTrigger > 0) shakeStartRef.current = clockRef.current; }, [wetShakeTrigger]);

  useFrame((_, rawDelta) => {
    if (!visible) return;
    const dt = Math.min(rawDelta, 0.05), t = (clockRef.current += dt);
    const spraying = isSprayingRef.current;
    const sx = showerXLocalRef.current;
    const dropSpan = rail.yLocal - tb.waterY - 0.06;

    for (let i = 0; i < dropSeeds.length; i++) {
      const m = dropRefs.current[i]; if (!m) continue;
      m.visible = spraying; if (!spraying) continue;
      const d = dropSeeds[i], u = (t * d.speed + d.phase) % 1;
      m.position.set(sx + d.rx * (0.72 + u * 0.36), rail.yLocal - 0.06 - u * dropSpan, rail.zLocal + d.rz * (0.72 + u * 0.36));
      m.scale.set(rail.dropThickness, 0.14 + u * 0.04, rail.dropThickness);
    }
    for (let i = 0; i < splashSeeds.length; i++) {
      const m = splashRefs.current[i]; if (!m) continue;
      m.visible = spraying; if (!spraying) continue;
      const s = splashSeeds[i], u = (t * s.speed + s.phase) % 1;
      m.position.set(sx + Math.cos(s.ang) * (0.08 + u * 0.26), tb.waterY + 0.06 + Math.sin(u * Math.PI) * 0.14, rail.zLocal + Math.sin(s.ang) * (0.08 + u * 0.22));
      m.scale.setScalar(0.032 * Math.sin(u * Math.PI));
    }
    if (tubSplashGroupRef.current && tubSplashStartRef.current !== null) {
      const age = t - tubSplashStartRef.current;
      if (age >= 0.72) { tubSplashStartRef.current = null; tubSplashGroupRef.current.visible = false; }
      else {
        tubSplashGroupRef.current.visible = true;
        const fade = Math.max(0, 1 - age / 0.72);
        for (let i = 0; i < tubSplashSeeds.length; i++) {
          const m = tubSplashRefs.current[i]; if (!m) continue;
          const sd = tubSplashSeeds[i];
          m.position.set(sd.x0 + sd.vx * age, tb.waterY + 0.04 + sd.vy * age - 2.35 * age * age, sd.z0 + sd.vz * age);
          m.scale.set(sd.r * fade, sd.r * fade * 1.45, sd.r * fade);
        }
      }
    }
    if (shakeGroupRef.current && shakeStartRef.current !== null) {
      const elapsed = t - shakeStartRef.current;
      if (elapsed >= ws.durationSec + 0.55) { shakeStartRef.current = null; shakeGroupRef.current.visible = false; }
      else {
        shakeGroupRef.current.visible = true;
        for (let i = 0; i < shakeSeeds.length; i++) {
          const m = shakeRefs.current[i]; if (!m) continue;
          const sd = shakeSeeds[i], age = elapsed - sd.delay;
          if (age <= 0 || age >= 0.62) { m.visible = false; continue; }
          m.visible = true;
          const fade = 1 - age / 0.62;
          m.position.set(sd.vx * age, sd.y0 + sd.vy * age - 0.5 * ws.dropletGravity * age * age, sd.vz * age);
          m.scale.set(sd.r * fade, sd.r * fade * 1.35, sd.r * fade);
        }
      }
    }
  });

  if (!visible) return null;
  return (
    <group name="BathEffects3D" position={tb.position}>
      {dropSeeds.map((_, i) => (
        <mesh key={`w-${i}`} ref={(el) => { dropRefs.current[i] = el; }} visible={false} geometry={DROP_GEO} material={DROP_MATS[i % 3 === 0 ? 0 : 1]} />
      ))}
      {splashSeeds.map((_, i) => (
        <mesh key={`sp-${i}`} ref={(el) => { splashRefs.current[i] = el; }} visible={false} geometry={DROPLET_GEO} material={SPLASH_MAT} />
      ))}
      <group ref={tubSplashGroupRef} visible={false}>
        {tubSplashSeeds.map((_, i) => (
          <mesh key={`ts-${i}`} ref={(el) => { tubSplashRefs.current[i] = el; }} geometry={DROPLET_GEO} material={SHAKE_MATS[i % 2]} />
        ))}
      </group>
      <group ref={shakeGroupRef} visible={false}>
        {shakeSeeds.map((_, i) => (
          <mesh key={`sh-${i}`} ref={(el) => { shakeRefs.current[i] = el; }} visible={false} geometry={DROPLET_GEO} material={SHAKE_MATS[i % 2]} />
        ))}
      </group>
    </group>
  );
}
