import { useEffect, useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import { CanvasTexture, ExtrudeGeometry, Path, Shape, SRGBColorSpace } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import { createPlumStallTexture } from '../../utils/roomTextures';

function createAquaWallTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 512);
    grad.addColorStop(0, '#37A8EC');
    grad.addColorStop(0.5, '#68CDF7');
    grad.addColorStop(1, '#4AB8EE');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 256, 512);
    // Soft glossy diagonal highlight + crisp sky-blue tile grid
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath(); ctx.moveTo(0, 60); ctx.lineTo(256, 0); ctx.lineTo(256, 95); ctx.lineTo(0, 175); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)'; ctx.lineWidth = 3;
    for (let x = 0; x <= 256; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke(); }
    for (let y = 0; y <= 512; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke(); }
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function createMirrorArtTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#5AA8FF'); g.addColorStop(0.65, '#3E82EB'); g.addColorStop(1, '#79B8FF');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    // Cute rainbow soap arch inside lower mirror caddy
    ['#FF6B8A', '#FFA94D', '#FFE066', '#69DB7C', '#4DABF7'].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(108, 232, 74 - i * 11, Math.PI, 0, false); ctx.fill();
    });
    // Tiny glossy reflection streak
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(76, 0); ctx.lineTo(0, 120); ctx.lineTo(0, 56); ctx.closePath(); ctx.fill();
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/**
 * Talking-Tom Bathroom background alcoves:
 * - Left glossy sky-blue/aqua tiled alcove w/ white arched divider + mirror/TP wall caddy
 * - Right white partition pillar framing cozy purple/plum patterned stall wall
 */
export function BathroomAlcoves3D({ showSpaLights = false }: { showSpaLights?: boolean }) {
  const aquaTex = useMemo(() => createAquaWallTexture(), []);
  const plumTex = useMemo(() => createPlumStallTexture(), []);
  const mirrorTex = useMemo(() => createMirrorArtTexture(), []);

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
    aquaTex.dispose(); plumTex.dispose(); mirrorTex.dispose(); archGeo.dispose();
  }, [aquaTex, plumTex, mirrorTex, archGeo]);

  return (
    <group name="BathroomAlcoves3D">
      {/* Left glossy sky-blue aqua tiled alcove wall (strictly inside x ∈ [-2.85, 0.20], clear of Room3D back wall & trim) */}
      <mesh position={[-1.325, 2.2, -2.12]}>
        <planeGeometry args={[3.05, 4.4]} />
        <meshStandardMaterial map={aquaTex} roughness={0.22} metalness={0.05} />
      </mesh>
      {/* Crisp white arched divider wall framing the left bathtub alcove (back bevel z = -2.065, front = -1.915) */}
      <mesh geometry={archGeo} position={[0, 0, -2.05]}>
        <meshStandardMaterial color="#F9FCFD" roughness={0.42} />
      </mesh>
      {/* White divider pillar separating left tub alcove from right toilet stall (x ∈ [0.14, 0.32], z ∈ [-2.11, -1.87]) */}
      <RoundedBox args={[0.18, 4.5, 0.24]} radius={0.025} smoothness={2} position={[0.23, 2.25, -1.99]}>
        <meshStandardMaterial color="#FFFFFF" roughness={0.38} />
      </RoundedBox>
      {/* Right purple/plum patterned stall wall backdrop (x ∈ [0.20, 2.85], flush at z = -2.12) */}
      <mesh position={[1.525, 2.2, -2.12]}>
        <planeGeometry args={[2.65, 4.4]} />
        <meshStandardMaterial map={plumTex} roughness={0.72} />
      </mesh>
      {/* Equipped Bathroom fairy/spa lights draped across the upper arch */}
      {showSpaLights && (
        <group position={[0, 2.66, -1.86]}>
          {[-1.5, -1.0, -0.5, 0, 0.5, 1.0, 1.5].map((lx, i) => (
            <group key={i} position={[lx, -Math.cos((lx / 1.5) * (Math.PI / 2)) * 0.16, 0]}>
              <mesh><sphereGeometry args={[0.044, 10, 8]} /><meshBasicMaterial color="#E0FAFF" toneMapped={false} /></mesh>
              <mesh><sphereGeometry args={[0.09, 10, 8]} /><meshBasicMaterial color="#7EDCF5" transparent opacity={0.3} depthWrite={false} toneMapped={false} /></mesh>
            </group>
          ))}
        </group>
      )}

      {/* Cute white-framed bathroom mirror / TP & toothbrush wall caddy above tub */}
      <group position={BATHROOM_CONFIG.props.mirrorCaddy.position}>
        <RoundedBox args={[0.76, 0.86, 0.1]} radius={0.09} smoothness={3}>
          <meshStandardMaterial color="#FFFFFF" roughness={0.28} />
        </RoundedBox>
        <mesh position={[0, 0, 0.052]}>
          <planeGeometry args={[0.6, 0.7]} />
          <meshStandardMaterial map={mirrorTex} roughness={0.14} metalness={0.08} />
        </mesh>
        {/* Toilet paper roll on mini chrome rod */}
        <group position={[-0.08, 0.12, 0.13]} rotation={[0, 0, Math.PI / 2]}>
          <mesh><cylinderGeometry args={[0.105, 0.105, 0.22, 16]} /><meshStandardMaterial color="#F8FCFE" roughness={0.78} /></mesh>
          <mesh><cylinderGeometry args={[0.04, 0.04, 0.225, 10]} /><meshStandardMaterial color="#C89F74" roughness={0.85} /></mesh>
          <mesh position={[0.06, -0.04, 0.09]} rotation={[0, 0, -Math.PI / 2]}>
            <boxGeometry args={[0.19, 0.14, 0.014]} /><meshStandardMaterial color="#F8FCFE" roughness={0.8} />
          </mesh>
        </group>
        {/* Cute toothbrush peeking on right side of mirror */}
        <group position={[0.2, 0.04, 0.095]} rotation={[0, 0, 0.08]}>
          <mesh><cylinderGeometry args={[0.022, 0.022, 0.34, 8]} /><meshStandardMaterial color="#38BDF8" roughness={0.32} /></mesh>
          <mesh position={[0, 0.17, 0.015]}><boxGeometry args={[0.05, 0.08, 0.04]} /><meshStandardMaterial color="#FFFFFF" roughness={0.5} /></mesh>
          <mesh position={[0, 0.19, 0.032]}><sphereGeometry args={[0.026, 8, 6]} /><meshStandardMaterial color="#F472B6" roughness={0.45} /></mesh>
        </group>
      </group>
    </group>
  );
}
