import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace, type Group, type Mesh, type MeshBasicMaterial, type Sprite, type SpriteMaterial } from 'three';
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

function createCravingBubbleTexture(emoji: string): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(255, 248, 232, 0.95)';
    ctx.strokeStyle = 'rgba(196, 154, 112, 0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(64, 54, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(44, 98, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(33, 112, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '50px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, 64, 56);
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/**
 * Lightweight 3D ambient mood cues around Freya:
 * - Rising stink/dust puffs when hygiene < 50% (stronger < 30%)
 * - Occasional floating 🍖 thought cue when hunger < 30%
 */
export function MoodEffects3D({ petPoseRef, needs, isSleeping, visible = true }: MoodEffects3DProps) {
  const groupRef = useRef<Group>(null);
  const puffRefs = useRef<(Mesh | null)[]>([]);
  const puffMatRefs = useRef<(MeshBasicMaterial | null)[]>([]);
  const spriteRef = useRef<Sprite>(null);
  const spriteMatRef = useRef<SpriteMaterial>(null);
  const clockRef = useRef(0);

  const cravingTex = useMemo(() => createCravingBubbleTexture(MOOD_CONFIG.hunger.cravingEmoji), []);
  useEffect(() => () => cravingTex.dispose(), [cravingTex]);

  const dirtySev = isSleeping ? 0 : getNeedSeverity(needs.cleanliness);
  const hungrySev = isSleeping ? 0 : getNeedSeverity(needs.hunger);
  const activePuffs =
    dirtySev >= 3 ? MOOD_CONFIG.hygiene.puffCountStrong : dirtySev >= MOOD_CONFIG.hygiene.minSeverityForPuffs ? MOOD_CONFIG.hygiene.puffCountNoticeable : 0;
  const puffColor = dirtySev >= 3 ? MOOD_CONFIG.hygiene.puffColorStrong : MOOD_CONFIG.hygiene.puffColorNoticeable;

  useFrame((_, rawDelta) => {
    if (!visible) return;
    const dt = Math.min(rawDelta, 0.05);
    clockRef.current += dt;
    const t = clockRef.current;

    if (groupRef.current) {
      groupRef.current.position.set(petPoseRef.current.x, petPoseRef.current.y, petPoseRef.current.z);
    }

    PUFF_SEEDS.forEach((s, idx) => {
      const m = puffRefs.current[idx];
      const mat = puffMatRefs.current[idx];
      if (!m || !mat) return;
      if (idx >= activePuffs) {
        m.visible = false;
        return;
      }
      m.visible = true;
      const u = (t * s.speed + s.phase) % 1;
      const r = s.baseR * (dirtySev >= 3 ? 1.25 : 0.92) * (0.75 + u * 0.85);
      m.position.set(s.x + Math.sin(u * Math.PI * 2 + s.phase * 5) * 0.08, 0.35 + u * 0.95, s.z);
      m.scale.setScalar(r);
      mat.opacity = Math.sin(u * Math.PI) * (dirtySev >= 3 ? 0.56 : 0.34);
    });

    const sp = spriteRef.current;
    const sm = spriteMatRef.current;
    if (sp && sm) {
      if (hungrySev < 3) {
        sp.visible = false;
        return;
      }
      const mc = MOOD_CONFIG.hunger;
      const cycle = t % mc.cravingIntervalSec;
      if (cycle > mc.cravingDurationSec) {
        sp.visible = false;
        return;
      }
      const u = cycle / mc.cravingDurationSec;
      sp.visible = true;
      sp.position.set(0.56, 1.38 + Math.sin(u * Math.PI) * 0.14 + u * 0.08, 0.22);
      const pop = Math.min(1, u * 5) * (0.85 + Math.sin(u * Math.PI) * 0.18);
      sp.scale.set(0.52 * pop, 0.52 * pop, 1);
      sm.opacity = Math.sin(u * Math.PI);
    }
  });

  return (
    <group ref={groupRef} visible={visible}>
      {PUFF_SEEDS.map((_, idx) => (
        <mesh
          key={idx}
          ref={(el) => { puffRefs.current[idx] = el; }}
          visible={false}
        >
          <sphereGeometry args={[1, 8, 8]} />
          <meshBasicMaterial
            ref={(el) => { puffMatRefs.current[idx] = el; }}
            color={puffColor}
            transparent
            opacity={0}
            depthWrite={false}
          />
        </mesh>
      ))}
      <sprite ref={spriteRef} visible={false}>
        <spriteMaterial ref={spriteMatRef} map={cravingTex} transparent opacity={0} depthWrite={false} />
      </sprite>
    </group>
  );
}

