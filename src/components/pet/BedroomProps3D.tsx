import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, CanvasTexture, SRGBColorSpace, type Group } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { WARDROBE_CONFIG } from '../../config/wardrobeConfig';
import type { FurnitureItemDef } from '../../utils/catalogLoaders';
import { stepBedBounce, type BedBounceState } from '../../utils/bedBounce';
import { OptionalGlbSlot } from './OptionalGlbSlot';
import { SmoothHoverGroup } from './SmoothHoverGroup';

/** Smooth Gaussian/cubic radial gradient fading seamlessly to exact `alpha = 0` before edges. */
function createLampGlowTexture(): CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const g = ctx.createRadialGradient(half, half, 0, half, half, half - 8);
    g.addColorStop(0.0, 'rgba(255, 244, 198, 0.68)');
    g.addColorStop(0.18, 'rgba(255, 226, 146, 0.36)');
    g.addColorStop(0.42, 'rgba(255, 206, 102, 0.14)');
    g.addColorStop(0.68, 'rgba(255, 190, 82, 0.035)');
    g.addColorStop(0.88, 'rgba(255, 182, 68, 0.006)');
    g.addColorStop(1.0, 'rgba(255, 180, 64, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface BedroomProps3DProps {
  isSleeping: boolean;
  isWardrobe: boolean;
  isDecorate: boolean;
  cabinetDecor?: FurnitureItemDef | null;
  lampDecor?: FurnitureItemDef | null;
  bedDecor?: FurnitureItemDef | null;
  bedBounceRef?: React.MutableRefObject<BedBounceState>;
  onClickBed: () => void;
  onClickLamp: () => void;
  onClickCabinet: () => void;
}

function Cabinet3D({ isSleeping, isWardrobe, interactive, decor, onClick }: {
  isSleeping: boolean; isWardrobe: boolean; interactive: boolean; decor?: FurnitureItemDef | null; onClick: () => void;
}) {
  const leftDoorRef = useRef<Group>(null);
  const rightDoorRef = useRef<Group>(null);
  const c = PET_LAYOUT_CONFIG.bedroomProps.cabinet;
  const wood = isSleeping ? '#7A5E52' : (decor?.color ?? '#C99A6C');
  const trim = isSleeping ? '#604942' : (decor?.trimColor ?? '#AE7E52');
  const panel = isSleeping ? '#917468' : (decor?.accentColor ?? '#E8C9A4');

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const k = 1 - Math.exp(-WARDROBE_CONFIG.doorLerpSpeed * dt);
    const target = isWardrobe ? WARDROBE_CONFIG.doorOpenAngleRad : 0;
    if (leftDoorRef.current) leftDoorRef.current.rotation.y += (-target - leftDoorRef.current.rotation.y) * k;
    if (rightDoorRef.current) rightDoorRef.current.rotation.y += (target - rightDoorRef.current.rotation.y) * k;
  });

  const hw = c.width / 2, doorW = hw - 0.05, doorH = c.height - 0.34;
  const doorCenterY = 0.17 + doorH / 2, frontZ = c.depth / 2 + 0.022;

  const builtInCabinet = (
    <>
      {[[-hw + 0.14, 0.075, 0.18], [hw - 0.14, 0.075, 0.18], [-hw + 0.14, 0.075, -0.18], [hw - 0.14, 0.075, -0.18]].map(([fx, fy, fz], i) => (
        <mesh key={i} position={[fx, fy, fz]}><sphereGeometry args={[0.078, 10, 8]} /><meshStandardMaterial color={trim} roughness={0.75} /></mesh>
      ))}
      <mesh position={[0, 0.1 + (c.height - 0.1) / 2, -0.02]}><boxGeometry args={[c.width, c.height - 0.1, c.depth]} /><meshStandardMaterial color={wood} roughness={0.72} /></mesh>
      <mesh position={[0, doorCenterY, c.depth / 2 - 0.018]}><planeGeometry args={[c.width - 0.14, doorH - 0.04]} /><meshStandardMaterial color={isWardrobe ? '#FFF5E8' : '#E7D5C2'} roughness={0.85} userData={{ noHoverGlow: true }} /></mesh>
      <mesh position={[0, doorCenterY + doorH * 0.27, c.depth / 2 - 0.008]}><boxGeometry args={[c.width - 0.16, 0.038, 0.16]} /><meshStandardMaterial color={trim} roughness={0.72} /></mesh>
      <mesh position={[0, doorCenterY + doorH * 0.2, c.depth / 2 - 0.004]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.017, 0.017, c.width - 0.18, 8]} /><meshStandardMaterial color="#D9A84E" metalness={0.68} roughness={0.28} /></mesh>
      {[[-c.width * 0.3, '#E07A6A'], [-c.width * 0.1, '#F5C451'], [c.width * 0.1, '#5C9E7D'], [c.width * 0.3, '#7C83D1']].map(([ox, col], i) => (
        <mesh key={i} position={[ox as number, doorCenterY + doorH * 0.09, c.depth / 2 + 0.002]}><boxGeometry args={[0.18, 0.44, 0.028]} /><meshStandardMaterial color={col as string} roughness={0.82} /></mesh>
      ))}
      <mesh position={[0, c.height + 0.04, 0.01]}><boxGeometry args={[c.width + 0.1, 0.095, c.depth + 0.09]} /><meshStandardMaterial color={trim} roughness={0.68} /></mesh>
      <mesh position={[0, 0.14, 0.01]}><boxGeometry args={[c.width + 0.05, 0.075, c.depth + 0.05]} /><meshStandardMaterial color={trim} roughness={0.7} /></mesh>
      <group ref={leftDoorRef} position={[-hw + 0.045, doorCenterY, frontZ]}>
        <mesh position={[doorW / 2, 0, 0]}><boxGeometry args={[doorW, doorH, 0.038]} /><meshStandardMaterial color={wood} roughness={0.68} /></mesh>
        <mesh position={[doorW / 2, 0, 0.022]}><boxGeometry args={[doorW - 0.12, doorH - 0.18, 0.014]} /><meshStandardMaterial color={panel} roughness={0.76} /></mesh>
        <mesh position={[doorW - 0.075, -0.06, 0.044]}><sphereGeometry args={[0.036, 12, 10]} /><meshStandardMaterial color="#F5C451" metalness={0.68} roughness={0.25} /></mesh>
      </group>
      <group ref={rightDoorRef} position={[hw - 0.045, doorCenterY, frontZ]}>
        <mesh position={[-doorW / 2, 0, 0]}><boxGeometry args={[doorW, doorH, 0.038]} /><meshStandardMaterial color={wood} roughness={0.68} /></mesh>
        <mesh position={[-doorW / 2, 0, 0.022]}><boxGeometry args={[doorW - 0.12, doorH - 0.18, 0.014]} /><meshStandardMaterial color={panel} roughness={0.76} /></mesh>
        <mesh position={[-doorW + 0.075, -0.06, 0.044]}><sphereGeometry args={[0.036, 12, 10]} /><meshStandardMaterial color="#F5C451" metalness={0.68} roughness={0.25} /></mesh>
      </group>
    </>
  );

  return (
    <SmoothHoverGroup name="Cabinet3D" position={c.position} interactive={interactive} onClick={onClick}>
      <OptionalGlbSlot glbPath={decor?.glbPath} label="CustomCabinet" scale={decor?.glbScale} offset={decor?.glbOffset} rotationY={decor?.glbRotationY} fallback={builtInCabinet} />
    </SmoothHoverGroup>
  );
}

function Lamp3D({ isSleeping, interactive, decor, onClick }: {
  isSleeping: boolean; interactive: boolean; decor?: FurnitureItemDef | null; onClick: () => void;
}) {
  const glowTex = useMemo(() => createLampGlowTexture(), []);
  useEffect(() => () => glowTex.dispose(), [glowTex]);

  const isMoon = decor?.id === 'bedroom_lamp_moon';
  const standCol = isSleeping ? '#4A3832' : (decor?.color ?? '#9E6E4A');
  const stemCol = isSleeping ? '#5A504B' : (decor?.trimColor ?? '#C79F74');
  const shadeOnCol = decor?.accentColor ?? '#FFF5CC';
  const moonOnCol = '#FFF2C2';
  const offShadeCol = isMoon ? '#48485C' : '#574F4B';
  const glowY = isMoon ? 0.94 : 0.92;
  const glowSize = isMoon ? 0.98 : 0.90;

  const builtInLamp = (
    <>
      <mesh position={[0, 0.31, 0]}><boxGeometry args={[0.36, 0.62, 0.36]} /><meshStandardMaterial color={standCol} roughness={0.76} /></mesh>
      <mesh position={[0, 0.31, 0.195]}><sphereGeometry args={[0.028, 10, 8]} /><meshStandardMaterial color="#F5C451" metalness={0.65} roughness={0.28} /></mesh>
      <mesh position={[0, 0.72, 0]}><cylinderGeometry args={[0.038, 0.068, 0.2, 12]} /><meshStandardMaterial color={stemCol} roughness={0.54} /></mesh>
      {isMoon ? (
        <mesh position={[0, 0.94, 0]}>
          <sphereGeometry args={[0.175, 20, 16]} />
          <meshStandardMaterial
            key={isSleeping ? 'moon_off' : 'moon_on'}
            color={isSleeping ? offShadeCol : moonOnCol}
            emissive={isSleeping ? '#000000' : moonOnCol}
            emissiveIntensity={isSleeping ? 0 : 0.26}
            roughness={isSleeping ? 0.92 : 0.55}
            metalness={0}
            toneMapped={true}
          />
        </mesh>
      ) : (
        <mesh position={[0, 0.92, 0]}>
          <cylinderGeometry args={[0.12, 0.21, 0.23, 18]} />
          <meshStandardMaterial
            key={isSleeping ? 'shade_off' : 'shade_on'}
            color={isSleeping ? offShadeCol : shadeOnCol}
            emissive={isSleeping ? '#000000' : shadeOnCol}
            emissiveIntensity={isSleeping ? 0 : 0.24}
            roughness={isSleeping ? 0.94 : 0.62}
            metalness={0}
            toneMapped={true}
          />
        </mesh>
      )}
      <mesh position={[0.075, 0.77, 0.075]}><cylinderGeometry args={[0.006, 0.006, 0.11, 6]} /><meshStandardMaterial color="#F5C451" metalness={0.7} roughness={0.25} /></mesh>
      <mesh position={[0.075, 0.705, 0.075]}><sphereGeometry args={[0.018, 8, 8]} /><meshStandardMaterial color="#F5C451" metalness={0.7} roughness={0.22} /></mesh>
      <sprite position={[0, glowY, -0.18]} scale={[glowSize, glowSize, 1]} visible={!isSleeping} renderOrder={0}>
        <spriteMaterial
          map={glowTex}
          transparent
          opacity={isSleeping ? 0 : 0.28}
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </sprite>
    </>
  );

  return (
    <SmoothHoverGroup name="Lamp3D" position={PET_LAYOUT_CONFIG.bedroomProps.lamp.position} interactive={interactive} onClick={onClick}>
      <OptionalGlbSlot glbPath={decor?.glbPath} label="CustomLamp" scale={decor?.glbScale} offset={decor?.glbOffset} rotationY={decor?.glbRotationY} fallback={builtInLamp} />
      <pointLight position={[0, 1.0, 0.26]} color="#FFD88A" intensity={isSleeping ? 0 : 1.15} visible={!isSleeping} distance={5.0} decay={2} />
    </SmoothHoverGroup>
  );
}

function Bed3D({ decor, interactive, bedBounceRef, onClick }: {
  decor?: FurnitureItemDef | null; interactive: boolean; bedBounceRef?: React.MutableRefObject<BedBounceState>; onClick: () => void;
}) {
  const bounceGroupRef = useRef<Group>(null);
  const rimCol = decor?.color ?? '#9B89C7';
  const cushionCol = decor?.accentColor ?? '#EFE9FC';
  const pillowCol = decor?.trimColor ?? '#F4A9B8';

  useFrame((state) => {
    const g = bounceGroupRef.current;
    if (!g || !bedBounceRef) return;
    const b = stepBedBounce(bedBounceRef.current, state.clock.elapsedTime);
    if (g.scale.y !== b.scaleY || g.scale.x !== b.scaleXZ) g.scale.set(b.scaleXZ, b.scaleY, b.scaleXZ);
  });

  const builtInBed = (
    <>
      <mesh position={[0, 0.125, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.38, 0.1, 14, 28]} />
        <meshStandardMaterial color={rimCol} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.095, 0]}>
        <cylinderGeometry args={[0.355, 0.375, 0.17, 24]} />
        <meshStandardMaterial color={cushionCol} roughness={0.94} />
      </mesh>
      <mesh position={[0.12, 0.195, -0.12]} rotation={[0.2, 0.32, 0.18]} scale={[0.145, 0.085, 0.1]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color={pillowCol} roughness={0.88} />
      </mesh>
    </>
  );

  return (
    <SmoothHoverGroup name="Bed3D" position={PET_LAYOUT_CONFIG.bedroomProps.bed.position} baseScale={[1.05, 1.0, 0.95]} interactive={interactive} onClick={onClick}>
      <group ref={bounceGroupRef}>
        <OptionalGlbSlot glbPath={decor?.glbPath} label="CustomBed" scale={decor?.glbScale} offset={decor?.glbOffset} rotationY={decor?.glbRotationY} fallback={builtInBed} />
      </group>
    </SmoothHoverGroup>
  );
}

/** Interactive Bedroom 3D furniture: Cabinet3D, Bed3D, Lamp3D (JSON-driven + optional `.glb`). */
export function BedroomProps3D({
  isSleeping, isWardrobe, isDecorate, cabinetDecor, lampDecor, bedDecor, bedBounceRef, onClickBed, onClickLamp, onClickCabinet
}: BedroomProps3DProps) {
  const interactive = !isWardrobe && !isDecorate;
  return (
    <>
      <Cabinet3D isSleeping={isSleeping} isWardrobe={isWardrobe} interactive={interactive} decor={cabinetDecor} onClick={onClickCabinet} />
      <Bed3D decor={bedDecor} interactive={interactive} bedBounceRef={bedBounceRef} onClick={onClickBed} />
      <Lamp3D isSleeping={isSleeping} interactive={interactive} decor={lampDecor} onClick={onClickLamp} />
    </>
  );
}
