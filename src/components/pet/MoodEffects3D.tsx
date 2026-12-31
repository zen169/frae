import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CanvasTexture, DoubleSide, MeshBasicMaterial, PlaneGeometry, SphereGeometry,
  SRGBColorSpace, type Group, type Mesh, type Sprite, type SpriteMaterial
} from 'three';
import { getNeedSeverity, MOOD_CONFIG } from '../../config/moodConfig';
import type { PetNeeds } from '../../types/game';
import { createWispySmokeTexture } from '../../utils/mudSplatterAssets';
import type { PetPoseState } from './CameraRig';

interface MoodEffects3DProps {
  petPoseRef: React.MutableRefObject<PetPoseState>;
  needs: PetNeeds;
  isSleeping: boolean;
  visible?: boolean;
}

const WISP_SEEDS = [
  { x: -0.34, z: 0.08, phase: 0.0, speed: 0.34, swayAmp: 0.13, baseW: 0.24, baseH: 0.56, maxTilt: 0.2 },
  { x: 0.32, z: -0.06, phase: 0.26, speed: 0.31, swayAmp: 0.14, baseW: 0.26, baseH: 0.62, maxTilt: -0.22 },
  { x: -0.08, z: -0.18, phase: 0.54, speed: 0.36, swayAmp: 0.12, baseW: 0.22, baseH: 0.54, maxTilt: 0.18 },
  { x: 0.16, z: 0.18, phase: 0.78, speed: 0.3, swayAmp: 0.15, baseW: 0.25, baseH: 0.6, maxTilt: -0.19 }
];

const FLY_SEEDS = [
  { rx: 0.44, rz: 0.34, yBase: 1.04, yAmp: 0.15, speed: 2.05, ySpeed: 3.1, phase: 0.0, wingHz: 54 },
  { rx: 0.52, rz: 0.4, yBase: 0.78, yAmp: 0.18, speed: -1.75, ySpeed: 2.6, phase: 2.1, wingHz: 60 },
  { rx: 0.38, rz: 0.3, yBase: 1.24, yAmp: 0.12, speed: 2.4, ySpeed: 3.6, phase: 4.0, wingHz: 50 },
  { rx: 0.58, rz: 0.44, yBase: 0.66, yAmp: 0.16, speed: -2.2, ySpeed: 2.9, phase: 1.15, wingHz: 58 }
];

// Module-level shared geometries & materials for zero-GC orbiting flies.
const FLY_BODY_GEO = new SphereGeometry(1, 6, 6);
const FLY_WING_GEO = new PlaneGeometry(1, 1);
const FLY_BODY_MAT = new MeshBasicMaterial({ color: MOOD_CONFIG.hygiene.flyBodyColor });
const FLY_WING_MAT = new MeshBasicMaterial({
  color: MOOD_CONFIG.hygiene.flyWingColor, transparent: true, opacity: 0.72, side: DoubleSide, depthWrite: false
});

function createCravingBubbleTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 128);
    // Warm cream thought bubble + trailing puffs
    ctx.fillStyle = 'rgba(255, 249, 236, 0.96)';
    ctx.strokeStyle = 'rgba(182, 134, 88, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(64, 52, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(43, 98, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(31, 113, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Crisp vector bowl with little bone (zero OS emoji!)
    ctx.save();
    ctx.translate(64, 54);
    // Tiny bone resting on top
    ctx.fillStyle = '#FFF7E8';
    ctx.strokeStyle = '#6B442A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-13, -15, 5.2, 0, Math.PI * 2);
    ctx.arc(-13, -7, 5.2, 0, Math.PI * 2);
    ctx.arc(13, -15, 5.2, 0, Math.PI * 2);
    ctx.arc(13, -7, 5.2, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillRect(-13, -15, 26, 8);
    ctx.beginPath();
    ctx.moveTo(-10, -15); ctx.lineTo(10, -15);
    ctx.moveTo(-10, -7); ctx.lineTo(10, -7);
    ctx.stroke();

    // Coral food bowl
    const bowlGrad = ctx.createLinearGradient(-22, -4, 22, 20);
    bowlGrad.addColorStop(0, '#F7947A');
    bowlGrad.addColorStop(1, '#CC523E');
    ctx.fillStyle = bowlGrad;
    ctx.strokeStyle = '#5E3626';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-24, -4);
    ctx.bezierCurveTo(-24, 14, -17, 20, 0, 20);
    ctx.bezierCurveTo(17, 20, 24, 14, 24, -4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Cream rim highlight
    ctx.fillStyle = '#FFF5E6';
    ctx.beginPath(); ctx.ellipse(0, -4, 25, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#A06238';
    ctx.beginPath(); ctx.ellipse(0, -4.5, 19, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(0, 9, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/**
 * Lightweight 3D ambient mood cues around Freya:
 * - Wispy swaying vertical gradient odor smoke trails (zero round spheres!) & orbiting 3D buzzing flies when dirty
 * - Occasional floating food thought cue when hunger < 30%
 */
export function MoodEffects3D({ petPoseRef, needs, isSleeping, visible = true }: MoodEffects3DProps) {
  const groupRef = useRef<Group>(null);
  const wispRefs = useRef<(Sprite | null)[]>([]);
  const wispMatRefs = useRef<(SpriteMaterial | null)[]>([]);
  const flyRefs = useRef<(Group | null)[]>([]);
  const wingLRefs = useRef<(Mesh | null)[]>([]);
  const wingRRefs = useRef<(Mesh | null)[]>([]);
  const spriteRef = useRef<Sprite>(null);
  const spriteMatRef = useRef<SpriteMaterial>(null);
  const clockRef = useRef(0);

  const smokeTex = useMemo(() => createWispySmokeTexture(), []);
  const cravingTex = useMemo(() => createCravingBubbleTexture(), []);
  useEffect(() => () => { smokeTex.dispose(); cravingTex.dispose(); }, [smokeTex, cravingTex]);

  const dirtySev = isSleeping ? 0 : getNeedSeverity(needs.cleanliness);
  const hungrySev = isSleeping ? 0 : getNeedSeverity(needs.hunger);
  const hy = MOOD_CONFIG.hygiene;
  const activeWisps = dirtySev >= 3 ? hy.puffCountStrong : dirtySev >= hy.minSeverityForPuffs ? hy.puffCountNoticeable : 0;
  const activeFlies = dirtySev >= 3 ? hy.flyCountStrong : dirtySev >= hy.minSeverityForPuffs ? hy.flyCountNoticeable : 0;
  const smokeColor = dirtySev >= 3 ? hy.puffColorStrong : hy.puffColorNoticeable;
  const peakOpacity = dirtySev >= 3 ? 0.45 : 0.3;

  useFrame((_, rawDelta) => {
    if (!visible) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = (clockRef.current += dt);

    if (groupRef.current) {
      groupRef.current.position.set(petPoseRef.current.x, petPoseRef.current.y, petPoseRef.current.z);
    }

    for (let idx = 0; idx < WISP_SEEDS.length; idx++) {
      const sp = wispRefs.current[idx], mat = wispMatRefs.current[idx];
      if (!sp || !mat) continue;
      if (idx >= activeWisps) { sp.visible = false; continue; }
      const s = WISP_SEEDS[idx], u = (t * s.speed + s.phase) % 1;
      const swayPhase = u * Math.PI * 2 + s.phase * 6.0;
      const expand = 0.8 + u * 0.72;
      sp.visible = true;
      sp.position.set(s.x + Math.sin(swayPhase) * s.swayAmp, 0.44 + u * 1.18, s.z);
      sp.scale.set(s.baseW * expand, s.baseH * (0.88 + u * 0.52), 1);
      mat.rotation = Math.cos(swayPhase) * s.maxTilt;
      mat.opacity = Math.sin(u * Math.PI) * peakOpacity;
    }

    for (let i = 0; i < FLY_SEEDS.length; i++) {
      const fg = flyRefs.current[i];
      if (!fg) continue;
      if (i >= activeFlies) { fg.visible = false; continue; }
      const f = FLY_SEEDS[i];
      const ang = t * f.speed + f.phase;
      const radWob = 1 + Math.sin(t * 2.9 + f.phase * 2) * 0.14;
      const fx = Math.cos(ang) * f.rx * radWob;
      const fz = Math.sin(ang + Math.sin(t * 1.7 + i) * 0.18) * f.rz * radWob;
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
      {WISP_SEEDS.map((_, idx) => (
        <sprite key={`w-${idx}`} ref={(el) => { wispRefs.current[idx] = el; }} visible={false}>
          <spriteMaterial ref={(el) => { wispMatRefs.current[idx] = el; }} map={smokeTex} color={smokeColor} transparent opacity={0} depthWrite={false} />
        </sprite>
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
