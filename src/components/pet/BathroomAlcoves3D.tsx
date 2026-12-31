import { useEffect, useMemo, useState } from 'react';
import { RoundedBox } from '@react-three/drei';
import { CanvasTexture, ExtrudeGeometry, Path, Shape, SRGBColorSpace, type Texture } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import type { SurfaceItemDef } from '../../utils/catalogLoaders';
import { loadOptionalTexture } from '../../utils/customAssetLoader';

interface BathroomAlcoves3DProps {
  wallDef: SurfaceItemDef | null;
}

function createMirrorArtTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#5AA8FF'); g.addColorStop(0.65, '#3E82EB'); g.addColorStop(1, '#79B8FF');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    ['#FF6B8A', '#FFA94D', '#FFE066', '#69DB7C', '#4DABF7'].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(108, 232, 74 - i * 11, Math.PI, 0, false); ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(76, 0); ctx.lineTo(0, 120); ctx.lineTo(0, 56); ctx.closePath(); ctx.fill();
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/**
 * Bathroom architectural alcoves:
 * - White arched divider framing bathtub alcove + right toilet stall divider
 * - Back wall surfaces dynamically respect the equipped `wallpaper` texture & tint
 * - Zero fairy/spa lights, zero windows, zero plants/ferns
 */
export function BathroomAlcoves3D({ wallDef }: BathroomAlcoves3DProps) {
  const mirrorTex = useMemo(() => createMirrorArtTexture(), []);
  const [alcoveTex, setAlcoveTex] = useState<Texture | null>(null);

  useEffect(() => {
    let alive = true;
    let cur: Texture | null = null;
    if (!wallDef?.texturePath) { setAlcoveTex(null); return; }
    const rep: [number, number] = [Math.max(1, wallDef.repeat[0] * 0.55), Math.max(1, wallDef.repeat[1] * 0.72)];
    void loadOptionalTexture(wallDef.texturePath, rep).then((tex) => {
      if (!alive) { tex?.dispose(); return; }
      cur = tex;
      setAlcoveTex(tex);
    });
    return () => { alive = false; cur?.dispose(); };
  }, [wallDef?.texturePath, wallDef?.repeat?.[0], wallDef?.repeat?.[1]]);

  const archGeo = useMemo(() => {
    const s = new Shape();
    s.moveTo(-2.85, 0); s.lineTo(0.14, 0); s.lineTo(0.14, 4.4); s.lineTo(-2.85, 4.4); s.closePath();
    const hole = new Path();
    hole.moveTo(-2.42, 0); hole.lineTo(-0.02, 0); hole.lineTo(-0.02, 1.85);
    hole.quadraticCurveTo(-0.1, 3.05, -1.22, 3.16);
    hole.quadraticCurveTo(-2.34, 3.05, -2.42, 1.85);
    hole.closePath();
    s.holes.push(hole);
    return new ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
  }, []);

  useEffect(() => () => {
    mirrorTex.dispose(); archGeo.dispose();
  }, [mirrorTex, archGeo]);

  const isDefaultAqua = !wallDef || wallDef.id === 'wall_tile_aqua';
  const leftCol = isDefaultAqua ? '#BCEEFC' : (wallDef.tint ?? '#FFFFFF');
  const rightCol = isDefaultAqua ? '#E3D6F2' : (wallDef.tint ?? '#FFFFFF');
  const rough = wallDef?.roughness ?? 0.34;

  return (
    <group name="BathroomAlcoves3D">
      {/* Left tub alcove back wall (uses equipped wallpaper texture) */}
      <mesh position={[-1.325, 2.2, -2.12]}>
        <planeGeometry args={[3.05, 4.4]} />
        <meshStandardMaterial key={alcoveTex ? alcoveTex.uuid : 'l_none'} map={alcoveTex ?? undefined} color={leftCol} roughness={rough} metalness={wallDef?.metalness ?? 0.03} />
      </mesh>
      {/* Crisp white arched divider wall framing the left bathtub alcove */}
      <mesh geometry={archGeo} position={[0, 0, -2.05]}>
        <meshStandardMaterial color="#F9FCFD" roughness={0.42} />
      </mesh>
      {/* White divider pillar separating left tub alcove from right toilet stall */}
      <RoundedBox args={[0.18, 4.5, 0.24]} radius={0.025} smoothness={2} position={[0.23, 2.25, -1.99]}>
        <meshStandardMaterial color="#FFFFFF" roughness={0.38} />
      </RoundedBox>
      {/* Right toilet stall back wall (uses equipped wallpaper texture) */}
      <mesh position={[1.525, 2.2, -2.12]}>
        <planeGeometry args={[2.65, 4.4]} />
        <meshStandardMaterial key={alcoveTex ? `r_${alcoveTex.uuid}` : 'r_none'} map={alcoveTex ?? undefined} color={rightCol} roughness={rough} />
      </mesh>

      {/* Cute white-framed bathroom mirror / TP & toothbrush wall caddy above tub */}
      <group position={BATHROOM_CONFIG.props.mirrorCaddy.position}>
        <RoundedBox args={[0.76, 0.86, 0.1]} radius={0.09} smoothness={3}>
          <meshStandardMaterial color="#FFFFFF" roughness={0.28} />
        </RoundedBox>
        <mesh position={[0, 0, 0.052]}>
          <planeGeometry args={[0.6, 0.7]} />
          <meshStandardMaterial map={mirrorTex} roughness={0.14} metalness={0.08} />
        </mesh>
        <group position={[-0.08, 0.12, 0.13]} rotation={[0, 0, Math.PI / 2]}>
          <mesh><cylinderGeometry args={[0.105, 0.105, 0.22, 16]} /><meshStandardMaterial color="#F8FCFE" roughness={0.78} /></mesh>
          <mesh><cylinderGeometry args={[0.04, 0.04, 0.225, 10]} /><meshStandardMaterial color="#C89F74" roughness={0.85} /></mesh>
          <mesh position={[0.06, -0.04, 0.09]} rotation={[0, 0, -Math.PI / 2]}>
            <boxGeometry args={[0.19, 0.14, 0.014]} /><meshStandardMaterial color="#F8FCFE" roughness={0.8} />
          </mesh>
        </group>
        <group position={[0.2, 0.04, 0.095]} rotation={[0, 0, 0.08]}>
          <mesh><cylinderGeometry args={[0.022, 0.022, 0.34, 8]} /><meshStandardMaterial color="#38BDF8" roughness={0.32} /></mesh>
          <mesh position={[0, 0.17, 0.015]}><boxGeometry args={[0.05, 0.08, 0.04]} /><meshStandardMaterial color="#FFFFFF" roughness={0.5} /></mesh>
          <mesh position={[0, 0.19, 0.032]}><sphereGeometry args={[0.026, 8, 6]} /><meshStandardMaterial color="#F472B6" roughness={0.45} /></mesh>
        </group>
      </group>
    </group>
  );
}
