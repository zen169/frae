import { useEffect, useMemo, useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace, type Mesh, type Sprite, type SpriteMaterial } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import type { FurnitureItemDef } from '../../utils/catalogLoaders';
import { OptionalGlbSlot } from './OptionalGlbSlot';
import { SmoothHoverGroup } from './SmoothHoverGroup';

interface Radio3DProps {
  interactive: boolean;
  isPlayingMusic: boolean;
  isSpotifyActive: boolean;
  isSleeping: boolean;
  decor?: FurnitureItemDef | null;
  onClick: () => void;
}

const NOTE_SEEDS = [
  { x: -0.14, phase: 0.0, speed: 0.42 },
  { x: 0.14, phase: 0.52, speed: 0.36 }
] as const;

function createNoteTexture(kind: 'single' | 'double', color: string): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 64, 64);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (kind === 'single') {
      ctx.beginPath(); ctx.ellipse(25, 45, 9, 7, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(32, 43); ctx.lineTo(32, 13); ctx.bezierCurveTo(44, 15, 47, 25, 42, 31); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(18, 46, 8, 6.2, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(42, 41, 8, 6.2, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(24, 44); ctx.lineTo(24, 16); ctx.lineTo(48, 12); ctx.lineTo(48, 39); ctx.stroke();
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(24, 17); ctx.lineTo(48, 13); ctx.stroke();
    }
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/**
 * Cozy retro tabletop Radio / Speaker on a tapered wooden stand in the Main Living Room.
 * Custom `.glb` swaps stay wrapped inside `SmoothHoverGroup` so click/hover always works!
 */
export function Radio3D({ interactive, isPlayingMusic, isSpotifyActive, isSleeping, decor = null, onClick }: Radio3DProps) {
  const { position, rotationY } = PET_LAYOUT_CONFIG.houseProps.radio;
  const coneRef = useRef<Mesh>(null);
  const noteRefs = useRef<(Sprite | null)[]>([]);
  const noteMatRefs = useRef<(SpriteMaterial | null)[]>([]);
  const clockRef = useRef(0);

  const noteTexA = useMemo(() => createNoteTexture('single', '#F6B94E'), []);
  const noteTexB = useMemo(() => createNoteTexture('double', '#6ED492'), []);
  useEffect(() => () => { noteTexA.dispose(); noteTexB.dispose(); }, [noteTexA, noteTexB]);

  const woodCol = isSleeping ? '#6D5242' : (decor?.color ?? '#A86E44');
  const trimCol = isSleeping ? '#8D7A6E' : (decor?.accentColor ?? '#FFF4E2');
  const standCol = isSleeping ? '#5A4236' : (decor?.trimColor ?? '#C99669');
  const dialGlow = isSpotifyActive ? '#5ED489' : isPlayingMusic ? '#FFD27A' : '#4E4036';
  const dialEmissive = isSpotifyActive ? 0.85 : isPlayingMusic ? 0.62 : 0;

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = (clockRef.current += dt);

    if (coneRef.current) {
      const pulse = isPlayingMusic ? 1 + Math.sin(t * 7.2) * 0.075 + Math.sin(t * 14.4) * 0.025 : 1;
      coneRef.current.scale.set(pulse, pulse, 1);
    }

    for (let i = 0; i < NOTE_SEEDS.length; i++) {
      const sp = noteRefs.current[i], mat = noteMatRefs.current[i];
      if (!sp || !mat) continue;
      if (!isPlayingMusic) { sp.visible = false; continue; }
      const n = NOTE_SEEDS[i], u = (t * n.speed + n.phase) % 1;
      sp.visible = true;
      sp.position.set(n.x + Math.sin(u * Math.PI * 2 + i * 2) * 0.065, 0.92 + u * 0.44, 0.08);
      sp.scale.setScalar(0.14 + Math.sin(u * Math.PI) * 0.045);
      mat.opacity = Math.sin(u * Math.PI) * 0.92;
    }
  });

  const builtInRadio = (
    <group rotation={[0, rotationY, 0]}>
      {[[-0.2, 0.21, -0.11, 0.08, -0.06], [0.2, 0.21, -0.11, -0.08, -0.06], [-0.2, 0.21, 0.11, 0.08, 0.06], [0.2, 0.21, 0.11, -0.08, 0.06]].map(([x, y, z, rz, rx], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[rx, 0, rz]}>
          <cylinderGeometry args={[0.024, 0.017, 0.44, 10]} />
          <meshStandardMaterial color={standCol} roughness={0.76} />
        </mesh>
      ))}
      <RoundedBox args={[0.62, 0.055, 0.38]} radius={0.02} smoothness={2} position={[0, 0.43, 0]}>
        <meshStandardMaterial color={standCol} roughness={0.72} />
      </RoundedBox>

      <group position={[0, 0.64, 0]}>
        {[[-0.19, -0.165, 0.08], [0.19, -0.165, 0.08], [-0.19, -0.165, -0.08], [0.19, -0.165, -0.08]].map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]}>
            <cylinderGeometry args={[0.022, 0.022, 0.036, 10]} />
            <meshStandardMaterial color="#3E2A1E" roughness={0.6} />
          </mesh>
        ))}
        <RoundedBox args={[0.52, 0.31, 0.24]} radius={0.045} smoothness={3}>
          <meshStandardMaterial color={woodCol} roughness={0.62} />
        </RoundedBox>
        <RoundedBox args={[0.46, 0.245, 0.036]} radius={0.028} smoothness={2} position={[0, 0, 0.112]}>
          <meshStandardMaterial color={trimCol} roughness={0.55} />
        </RoundedBox>

        <mesh position={[-0.095, 0, 0.132]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.095, 0.095, 0.012, 24]} />
          <meshStandardMaterial color="#3E2C22" roughness={0.85} />
        </mesh>
        <mesh ref={coneRef} position={[-0.095, 0, 0.136]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.072, 0.072, 0.01, 20]} />
          <meshStandardMaterial color="#594032" roughness={0.78} />
        </mesh>
        {[-0.055, -0.018, 0.018, 0.055].map((gy, i) => (
          <mesh key={i} position={[-0.095, gy, 0.143]}>
            <boxGeometry args={[0.145 - Math.abs(gy) * 0.45, 0.008, 0.008]} />
            <meshStandardMaterial color="#E6C99E" roughness={0.55} />
          </mesh>
        ))}

        <mesh position={[0.11, 0.05, 0.132]}>
          <boxGeometry args={[0.17, 0.068, 0.012]} />
          <meshStandardMaterial color={dialGlow} emissive={dialGlow} emissiveIntensity={dialEmissive} roughness={0.3} />
        </mesh>
        <mesh position={[isSpotifyActive ? 0.135 : 0.085, 0.05, 0.14]}>
          <boxGeometry args={[0.008, 0.052, 0.008]} />
          <meshStandardMaterial color="#D94B43" roughness={0.4} />
        </mesh>
        {[0.065, 0.155].map((kx, i) => (
          <mesh key={i} position={[kx, -0.048, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.032, 0.036, 0.028, 16]} />
            <meshStandardMaterial color="#E8B955" metalness={0.62} roughness={0.28} />
          </mesh>
        ))}

        <mesh position={[0, 0.175, -0.02]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.014, 0.014, 0.24, 10]} />
          <meshStandardMaterial color="#D9A84E" metalness={0.6} roughness={0.3} />
        </mesh>
        <group position={[-0.17, 0.15, -0.05]} rotation={[0.1, 0, 0.26]}>
          <mesh position={[0, 0.17, 0]}>
            <cylinderGeometry args={[0.006, 0.01, 0.34, 8]} />
            <meshStandardMaterial color="#D9E2E8" metalness={0.85} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.345, 0]}>
            <sphereGeometry args={[0.018, 10, 8]} />
            <meshStandardMaterial color="#E8B955" metalness={0.72} roughness={0.24} />
          </mesh>
        </group>
      </group>
    </group>
  );

  return (
    <SmoothHoverGroup
      name="Radio3D"
      position={position}
      interactive={interactive}
      onClick={onClick}
    >
      <OptionalGlbSlot
        glbPath={decor?.glbPath}
        label="CustomRadio"
        scale={decor?.glbScale}
        offset={decor?.glbOffset}
        rotationY={decor?.glbRotationY ?? rotationY}
        fallback={builtInRadio}
      />
      {NOTE_SEEDS.map((_, i) => (
        <sprite key={i} ref={(el) => { noteRefs.current[i] = el; }} visible={false}>
          <spriteMaterial
            ref={(el) => { noteMatRefs.current[i] = el; }}
            map={isSpotifyActive ? noteTexB : noteTexA}
            transparent opacity={0} depthWrite={false}
          />
        </sprite>
      ))}
    </SmoothHoverGroup>
  );
}
