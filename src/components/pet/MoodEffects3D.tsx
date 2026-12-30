import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CanvasTexture, DoubleSide, MeshBasicMaterial, PlaneGeometry, SphereGeometry,
  SRGBColorSpace, type Group, type Mesh, type MeshBasicMaterial as MeshBasicMat,
  type Sprite, type SpriteMaterial
} from 'three';
import { getNeedSeverity, MOOD_CONFIG } from '../../config/moodConfig';
import type { PetNeeds } from '../../types/game';
import type { PetPoseState } from './CameraRig';

interface MoodEffects3DProps {
  petPoseRef: React.MutableRefObject<PetPoseState>;
  needs: PetNeeds;
  isSleeping: boolean;
  visible?: boolean;
}

const PUFF_SEEDS = [
  { x: -0.52, z: 0.14, phase: 0.0, speed: 0.55, baseR: 0.055 },
  { x: 0.5, z: -0.05, phase: 0.25, speed: 0.48, baseR: 0.062 },
  { x: -0.34, z: -0.24, phase: 0.5, speed: 0.62, baseR: 0.05 },
  { x: 0.36, z: 0.22, phase: 0.72, speed: 0.52, baseR: 0.066 },
  { x: 0.05, z: -0.3, phase: 0.9, speed: 0.58, baseR: 0.056 }
];

const FLY_SEEDS = [
  { rx: 0.44, rz: 0.34, yBase: 1.04, yAmp: 0.15, speed: 2.05, ySpeed: 3.1, phase: 0.0, wingHz: 54 },
  { rx: 0.52, rz: 0.4, yBase: 0.78, yAmp: 0.18, speed: -1.75, ySpeed: 2.6, phase: 2.1, wingHz: 60 },
  { rx: 0.38, rz: 0.3, yBase: 1.24, yAmp: 0.12, speed: 2.4, ySpeed: 3.6, phase: 4.0, wingHz: 50 },
  { rx: 0.58, rz: 0.44, yBase: 0.66, yAmp: 0.16, speed: -2.2, ySpeed: 2.9, phase: 1.15, wingHz: 58 }
];

// Module-level shared geometries & materials for zero-GC orbiting fly & puff particles.
const PUFF_GEO = new SphereGeometry(1, 8, 8);
const FLY_BODY_GEO = new SphereGeometry(1, 6, 6);
const FLY_WING_GEO = new PlaneGeometry(1, 1);
const FLY_BODY_MAT = new MeshBasicMaterial({ color: MOOD_CONFIG.hygiene.flyBodyColor });
const FLY_WING_MAT = new MeshBasicMaterial({
  color: MOOD_CONFIG.hygiene.flyWingColor, transparent: true, opacity: 0.72, side: DoubleSide, depthWrite: false
});

function createCravingBubbleTexture(emoji: string): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(255, 248, 232, 0.95)';
    ctx.strokeStyle = 'rgba(196, 154, 112, 0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(64, 54, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(44, 98, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(33, 112, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = '50px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(emoji, 64, 56);
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/**
 * Lightweight 3D ambient mood cues around Freya:
 * - Rising stink puffs & orbiting animated buzzing flies when cleanliness < 50% (stronger < 30%)
 * - Occasional floating food thought cue when hunger < 30%
 */
export function MoodEffects3D({ petPoseRef, needs, isSleeping, visible = true }: MoodEffects3DProps) {
  const groupRef = useRef<Group>(null);
  const puffRefs = useRef<(Mesh | null)[]>([]);
  const puffMatRefs = useRef<(MeshBasicMat | null)[]>([]);
  const flyRefs = useRef<(Group | null)[]>([]);
  const wingLRefs = useRef<(Mesh | null)[]>([]);
  const wingRRefs = useRef<(Mesh | null)[]>([]);
  const spriteRef = useRef<Sprite>(null);
  const spriteMatRef = useRef<SpriteMaterial>(null);
  const clockRef = useRef(0);

  const cravingTex = useMemo(() => createCravingBubbleTexture(MOOD_CONFIG.hunger.cravingEmoji), []);
  useEffect(() => () => cravingTex.dispose(), [cravingTex]);

  const dirtySev = isSleeping ? 0 : getNeedSeverity(needs.cleanliness);
  const hungrySev = isSleeping ? 0 : getNeedSeverity(needs.hunger);
  const hy = MOOD_CONFIG.hygiene;
  const activePuffs = dirtySev >= 3 ? hy.puffCountStrong : dirtySev >= hy.minSeverityForPuffs ? hy.puffCountNoticeable : 0;
  const activeFlies = dirtySev >= 3 ? hy.flyCountStrong : dirtySev >= hy.minSeverityForPuffs ? hy.flyCountNoticeable : 0;
  const puffColor = dirtySev >= 3 ? hy.puffColorStrong : hy.puffColorNoticeable;

  useFrame((_, rawDelta) => {
    if (!visible) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = (clockRef.current += dt);

    if (groupRef.current) {
      groupRef.current.position.set(petPoseRef.current.x, petPoseRef.current.y, petPoseRef.current.z);
    }

    for (let idx = 0; idx < PUFF_SEEDS.length; idx++) {
      const m = puffRefs.current[idx], mat = puffMatRefs.current[idx];
      if (!m || !mat) continue;
      if (idx >= activePuffs) { m.visible = false; continue; }
      const s = PUFF_SEEDS[idx], u = (t * s.speed + s.phase) % 1;
      const r = s.baseR * (dirtySev >= 3 ? 1.25 : 0.92) * (0.75 + u * 0.85);
      m.visible = true;
      m.position.set(s.x + Math.sin(u * Math.PI * 2 + s.phase * 5) * 0.08, 0.35 + u * 0.95, s.z);
      m.scale.setScalar(r);
      mat.opacity = Math.sin(u * Math.PI) * (dirtySev >= 3 ? 0.56 : 0.34);
    }

    for (let i = 0; i < FLY_SEEDS.length; i++) {
      const fg = flyRefs.current[i];
      if (!fg) continue;
      if (i >= activeFlies) { fg.visible = false; continue; }
      const f = FLY_SEEDS[i];
      const ang = t * f.speed + f.phase;
      const radWob = 1 + Math.sin(t * 2.9 + f.phase * 2) * 0.14;
      const fx = Math.cos(ang) * f.rx * radWob;
      const fz = Math.sin(ang * 1.0 + Math.sin(t * 1.7 + i) * 0.18) * f.rz * radWob;
      const fy = f.yBase + Math.sin(t * f.ySpeed + f.phase) * f.yAmp + Math.cos(ang * 2) * 0.04;
      const vx = -Math.sin(ang) * f.rx * f.speed;
      const vz = Math.cos(ang) * f.rz * f.speed;
      fg.visible = true;
      fg.position.set(fx, fy, fz);
      fg.rotation.set(0.12 * Math.sin(t * f.ySpeed), Math.atan2(vx, vz), 0);
      const flap = Math.sin(t * f.wingHz + i) * 0.85 + 0.2;
      if (wingLRefs.current[i]) wingLRefs.current[i]!.rotation.z = flap;
      if (wingRRefs.current[i]) wingRRefs.current[i]!.rotation.z = -flap;
    }

    const sp = spriteRef.current, sm = spriteMatRef.current;
    if (sp && sm) {
      if (hungrySev < 3) { sp.visible = false; return; }
      const mc = MOOD_CONFIG.hunger, cycle = t % mc.cravingIntervalSec;
      if (cycle > mc.cravingDurationSec) { sp.visible = false; return; }
      const u = cycle / mc.cravingDurationSec;
      const pop = Math.min(1, u * 5) * (0.85 + Math.sin(u * Math.PI) * 0.18);
      sp.visible = true;
      sp.position.set(0.56, 1.38 + Math.sin(u * Math.PI) * 0.14 + u * 0.08, 0.22);
      sp.scale.set(0.52 * pop, 0.52 * pop, 1);
      sm.opacity = Math.sin(u * Math.PI);
    }
  });

  return (
    <group ref={groupRef} visible={visible}>
      {PUFF_SEEDS.map((_, idx) => (
        <mesh key={`p-${idx}`} ref={(el) => { puffRefs.current[idx] = el; }} visible={false} geometry={PUFF_GEO}>
          <meshBasicMaterial ref={(el) => { puffMatRefs.current[idx] = el; }} color={puffColor} transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
      {FLY_SEEDS.map((_, idx) => (
        <group key={`f-${idx}`} ref={(el) => { flyRefs.current[idx] = el; }} visible={false}>
          <mesh geometry={FLY_BODY_GEO} material={FLY_BODY_MAT} scale={[0.022, 0.017, 0.032]} />
          <mesh ref={(el) => { wingLRefs.current[idx] = el; }} geometry={FLY_WING_GEO} material={FLY_WING_MAT} position={[-0.02, 0.014, -0.002]} rotation={[Math.PI / 2, 0, 0]} scale={[0.038, 0.022, 1]} />
          <mesh ref={(el) => { wingRRefs.current[idx] = el; }} geometry={FLY_WING_GEO} material={FLY_WING_MAT} position={[0.02, 0.014, -0.002]} rotation={[Math.PI / 2, 0, 0]} scale={[0.038, 0.022, 1]} />
        </group>
      ))}
      <sprite ref={spriteRef} visible={false}>
        <spriteMaterial ref={spriteMatRef} map={cravingTex} transparent opacity={0} depthWrite={false} />
      </sprite>
    </group>
  );
}
