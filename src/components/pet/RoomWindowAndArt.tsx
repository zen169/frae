import { useEffect, useMemo } from 'react';
import { Color } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import type { FurnitureItemDef } from '../../utils/catalogLoaders';
import { createPleatedCurtainGeo, createTieBackBandGeo } from '../../utils/curtainGeometry';
import { createGlassSheenTexture, type ManilaSkyState } from '../../utils/manilaSky';
import { ExteriorParallaxSky } from './ExteriorParallaxSky';
import { OptionalGlbSlot } from './OptionalGlbSlot';

interface RoomWindowAndArtProps {
  backZ: number;
  sky: ManilaSkyState;
  trimColor: string;
  curtainColor: string;
  curtainDecor?: FurnitureItemDef | null;
}

const NIGHT_COOL = new Color('#C2CAE2');
const RING_XS_LEFT = [-0.88, -0.78, -0.68, -0.58, -0.48] as const;
const RING_XS_RIGHT = [0.48, 0.58, 0.68, 0.78, 0.88] as const;

function tintForNight(hex: string, isNight: boolean, amount = 0.18): string {
  const c = new Color(hex);
  if (isNight) c.lerp(NIGHT_COOL, amount);
  return `#${c.getHexString()}`;
}

/**
 * Clean rectangular molded 3D Living Room window around a real wall cutout,
 * with recessed wall jambs, flush `+` mullions, deep sill, faint glass reflection,
 * sculpted multi-fold pleated curtains (inside `<OptionalGlbSlot>`), and deep 3D parallax sky.
 */
export function RoomWindowAndArt({
  backZ,
  sky,
  trimColor,
  curtainColor,
  curtainDecor = null
}: RoomWindowAndArtProps) {
  const isNight = sky.phase === 'night';
  const win = PET_LAYOUT_CONFIG.houseProps.window;
  const winW = win.width;
  const winH = win.height;
  const winCy = win.bottomY + winH / 2;

  const casingCol = tintForNight('#FFFDF9', isNight, 0.12);
  const sashCol = tintForNight('#F7F1E8', isNight, 0.14);
  const revealCol = tintForNight('#EFE6DA', isNight, 0.18);
  const sillCol = tintForNight(curtainDecor?.trimColor ?? trimColor, isNight, 0.14);
  const drapeCol = tintForNight(curtainDecor?.color ?? curtainColor, isNight, 0.15);
  const tieCol = tintForNight(curtainDecor?.accentColor ?? '#FFF2E3', isNight, 0.12);
  const rodCol = isNight ? '#6E5548' : '#8C664C';
  const brassCol = isNight ? '#C8A86C' : '#E2BA6B';

  const drapeH = 1.66;
  const drapeW = 0.48;
  const innerEdgeX = 0.44;
  const rodY = win.bottomY + winH + 0.14;
  const rodZ = 0.175;
  const casingW = 0.082;
  const revealD = 0.15;

  const geos = useMemo(() => ({
    leftDrape: createPleatedCurtainGeo('left', drapeW, drapeH, -innerEdgeX),
    rightDrape: createPleatedCurtainGeo('right', drapeW, drapeH, innerEdgeX),
    leftTie: createTieBackBandGeo('left', drapeW, drapeH, -innerEdgeX),
    rightTie: createTieBackBandGeo('right', drapeW, drapeH, innerEdgeX)
  }), []);
  useEffect(() => () => {
    geos.leftDrape.dispose(); geos.rightDrape.dispose();
    geos.leftTie.dispose(); geos.rightTie.dispose();
  }, [geos]);

  const glassTex = useMemo(() => createGlassSheenTexture(), []);
  useEffect(() => () => glassTex.dispose(), [glassTex]);

  const builtInDrapes = (
    <group name="SculptedPleatedCurtains">
      {/* Mounting brackets anchored flush to back wall */}
      {[-0.74, 0.74].map((bx) => (
        <mesh key={bx} position={[bx, rodY, rodZ / 2]}>
          <boxGeometry args={[0.042, 0.056, rodZ + 0.02]} />
          <meshStandardMaterial color={rodCol} roughness={0.55} />
        </mesh>
      ))}
      {/* Sleek curtain rod & round finials */}
      <mesh position={[0, rodY, rodZ]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.02, 2.08, 16]} />
        <meshStandardMaterial color={rodCol} roughness={0.48} metalness={0.18} />
      </mesh>
      {[-1.06, 1.06].map((fx) => (
        <group key={fx} position={[fx, rodY, rodZ]}>
          <mesh position={[fx < 0 ? 0.02 : -0.02, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.028, 0.024, 0.036, 14]} />
            <meshStandardMaterial color={brassCol} metalness={0.7} roughness={0.28} />
          </mesh>
          <mesh position={[fx < 0 ? -0.022 : 0.022, 0, 0]}>
            <sphereGeometry args={[0.046, 16, 12]} />
            <meshStandardMaterial color={brassCol} metalness={0.72} roughness={0.25} />
          </mesh>
        </group>
      ))}
      {/* Hanging rings */}
      {[...RING_XS_LEFT, ...RING_XS_RIGHT].map((rx) => (
        <mesh key={rx} position={[rx, rodY - 0.012, rodZ]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.034, 0.0065, 8, 16]} />
          <meshStandardMaterial color={brassCol} metalness={0.72} roughness={0.28} />
        </mesh>
      ))}
      {/* Multi-fold pleated fabric drapes & curved tie-back bands (clear in front of deep sill) */}
      <group position={[0, rodY - 0.03, rodZ + 0.01]}>
        <mesh geometry={geos.leftDrape}>
          <meshStandardMaterial color={drapeCol} vertexColors roughness={0.88} side={2} />
        </mesh>
        <mesh geometry={geos.rightDrape}>
          <meshStandardMaterial color={drapeCol} vertexColors roughness={0.88} side={2} />
        </mesh>
        <mesh geometry={geos.leftTie}>
          <meshStandardMaterial color={tieCol} roughness={0.78} side={2} />
        </mesh>
        <mesh geometry={geos.rightTie}>
          <meshStandardMaterial color={tieCol} roughness={0.78} side={2} />
        </mesh>
        {[-0.775, 0.775].map((kx) => (
          <mesh key={kx} position={[kx, -0.63 * drapeH, 0.086]}>
            <sphereGeometry args={[0.022, 10, 8]} />
            <meshStandardMaterial color={brassCol} metalness={0.68} roughness={0.3} />
          </mesh>
        ))}
      </group>
    </group>
  );

  return (
    <>
      {/* Deep 3D Parallax Exterior Sky placed far behind the Living Room wall cutout */}
      <ExteriorParallaxSky
        sky={sky}
        centerX={win.centerX}
        centerY={2.15}
        backdropZ={-5.9}
        starsZ={-5.15}
        celestialZ={-4.6}
        cloudZRange={[-4.32, -3.65]}
        backdropWidth={15.6}
        backdropHeight={7.4}
        curveRadius={20}
        celestialBaseY={2.34}
        celestialScale={1.0}
        cloudScale={1.0}
        cloudSpanX={4.6}
        cloudBandY={[1.55, 2.75]}
      />

      {/* Molded 3D rectangular window frame fitted tightly around wall cutout */}
      <group position={[win.centerX, 0, backZ]}>
        {/* Recessed inner wall jamb reveals (flush corners) */}
        <mesh position={[-winW / 2 - 0.01, winCy, -revealD / 2]}><boxGeometry args={[0.02, winH, revealD]} /><meshStandardMaterial color={revealCol} roughness={0.82} /></mesh>
        <mesh position={[winW / 2 + 0.01, winCy, -revealD / 2]}><boxGeometry args={[0.02, winH, revealD]} /><meshStandardMaterial color={revealCol} roughness={0.82} /></mesh>
        <mesh position={[0, win.bottomY + winH + 0.01, -revealD / 2]}><boxGeometry args={[winW + 0.04, 0.02, revealD]} /><meshStandardMaterial color={revealCol} roughness={0.82} /></mesh>
        <mesh position={[0, win.bottomY - 0.01, -revealD / 2]}><boxGeometry args={[winW + 0.04, 0.02, revealD]} /><meshStandardMaterial color={revealCol} roughness={0.82} /></mesh>

        {/* Crisp outer molded casing flush on the interior wall (zero corner overlap) */}
        <mesh position={[-winW / 2 - casingW / 2, winCy, 0.022]}><boxGeometry args={[casingW, winH, 0.046]} /><meshStandardMaterial color={casingCol} roughness={0.56} /></mesh>
        <mesh position={[winW / 2 + casingW / 2, winCy, 0.022]}><boxGeometry args={[casingW, winH, 0.046]} /><meshStandardMaterial color={casingCol} roughness={0.56} /></mesh>
        <mesh position={[0, win.bottomY + winH + casingW / 2, 0.022]}><boxGeometry args={[winW + casingW * 2, casingW, 0.046]} /><meshStandardMaterial color={casingCol} roughness={0.56} /></mesh>

        {/* Recessed inner sash & flush `+` mullions (zero protruding curved bars!) */}
        <mesh position={[-winW / 2 + 0.02, winCy, -0.058]}><boxGeometry args={[0.04, winH - 0.08, 0.036]} /><meshStandardMaterial color={sashCol} roughness={0.58} /></mesh>
        <mesh position={[winW / 2 - 0.02, winCy, -0.058]}><boxGeometry args={[0.04, winH - 0.08, 0.036]} /><meshStandardMaterial color={sashCol} roughness={0.58} /></mesh>
        <mesh position={[0, win.bottomY + winH - 0.02, -0.058]}><boxGeometry args={[winW, 0.04, 0.036]} /><meshStandardMaterial color={sashCol} roughness={0.58} /></mesh>
        <mesh position={[0, win.bottomY + 0.02, -0.058]}><boxGeometry args={[winW, 0.04, 0.036]} /><meshStandardMaterial color={sashCol} roughness={0.58} /></mesh>
        <mesh position={[0, winCy, -0.058]}><boxGeometry args={[0.032, winH - 0.08, 0.03]} /><meshStandardMaterial color={sashCol} roughness={0.56} /></mesh>
        <mesh position={[0, winCy, -0.058]}><boxGeometry args={[winW - 0.08, 0.032, 0.03]} /><meshStandardMaterial color={sashCol} roughness={0.56} /></mesh>

        {/* Faint glass reflection sheen */}
        <mesh position={[0, winCy, -0.072]} renderOrder={0}>
          <planeGeometry args={[winW - 0.06, winH - 0.06]} />
          <meshBasicMaterial map={glassTex} transparent opacity={0.14} depthWrite={false} fog={false} />
        </mesh>

        {/* Deep window sill ledge + decorative apron trim */}
        <mesh position={[0, win.bottomY - 0.03, 0.0]}><boxGeometry args={[winW + 0.24, 0.062, 0.26]} /><meshStandardMaterial color={sillCol} roughness={0.62} /></mesh>
        <mesh position={[0, win.bottomY - 0.082, 0.024]}><boxGeometry args={[winW + 0.14, 0.044, 0.044]} /><meshStandardMaterial color={casingCol} roughness={0.58} /></mesh>

        {/* Sculpted Pleated Curtains (supports custom `.glb` swap via `<OptionalGlbSlot>`) */}
        <OptionalGlbSlot
          glbPath={curtainDecor?.glbPath}
          label="CustomCurtain"
          scale={curtainDecor?.glbScale}
          offset={curtainDecor?.glbOffset}
          rotationY={curtainDecor?.glbRotationY}
          fallback={builtInDrapes}
        />
      </group>

      {/* Soft exterior sunlight / moonlight cast on floorboards */}
      <mesh position={[win.centerX, 0.009, -1.16]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.42, 1.72]} />
        <meshBasicMaterial color={sky.sunbeamColor} transparent opacity={sky.sunbeamOpacity} depthWrite={false} />
      </mesh>
    </>
  );
}
