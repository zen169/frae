import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, type Mesh, type MeshBasicMaterial, type MeshStandardMaterial } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import type { FurnitureItemDef } from '../../utils/catalogLoaders';
import {
  computeCurtainRingX, createPleatedCurtainGeo, createTieBackBandGeo, updatePleatedCurtainGeo
} from '../../utils/curtainGeometry';
import { createGlassSheenTexture, type ManilaSkyState } from '../../utils/manilaSky';
import { ExteriorParallaxSky } from './ExteriorParallaxSky';
import { OptionalGlbSlot } from './OptionalGlbSlot';
import { SmoothHoverGroup } from './SmoothHoverGroup';

interface RoomWindowAndArtProps {
  backZ: number;
  sky: ManilaSkyState;
  trimColor: string;
  curtainColor: string;
  curtainDecor?: FurnitureItemDef | null;
  curtainsClosed?: boolean;
  interactive?: boolean;
  onToggleCurtains?: () => void;
}

const NIGHT_COOL = new Color('#C2CAE2');
const RING_COUNT_PER_SIDE = 5;
const RING_INDICES = [0, 1, 2, 3, 4] as const;

function tintForNight(hex: string, isNight: boolean, amount = 0.18): string {
  const c = new Color(hex);
  if (isNight) c.lerp(NIGHT_COOL, amount);
  return `#${c.getHexString()}`;
}

/**
 * Clean rectangular molded 3D Living Room window around a real wall cutout with
 * clickable open <-> closed pleated drapes (`~0.45s` damped slide & un-cinch),
 * sliding curtain rings, tie-back fade/tuck, and dimmed interior light cast when closed.
 */
export function RoomWindowAndArt({
  backZ, sky, trimColor, curtainColor, curtainDecor = null,
  curtainsClosed = false, interactive = false, onToggleCurtains
}: RoomWindowAndArtProps) {
  const isNight = sky.phase === 'night';
  const win = PET_LAYOUT_CONFIG.houseProps.window;
  const winW = win.width, winH = win.height, winCy = win.bottomY + winH / 2;

  const casingCol = tintForNight('#FFFDF9', isNight, 0.12);
  const sashCol = tintForNight('#F7F1E8', isNight, 0.14);
  const revealCol = tintForNight('#EFE6DA', isNight, 0.18);
  const sillCol = tintForNight(curtainDecor?.trimColor ?? trimColor, isNight, 0.14);
  const drapeCol = tintForNight(curtainDecor?.color ?? curtainColor, isNight, 0.15);
  const tieCol = tintForNight(curtainDecor?.accentColor ?? '#FFF2E3', isNight, 0.12);
  const rodCol = isNight ? '#6E5548' : '#8C664C';
  const brassCol = isNight ? '#C8A86C' : '#E2BA6B';

  const drapeH = 1.66, drapeW = 0.48, innerEdgeX = 0.44;
  const rodY = win.bottomY + winH + 0.14, rodZ = 0.175;
  const casingW = 0.082, revealD = 0.15;

  const progressRef = useRef(curtainsClosed ? 1 : 0);
  const leftRingRefs = useRef<(Mesh | null)[]>([]);
  const rightRingRefs = useRef<(Mesh | null)[]>([]);
  const leftTieRef = useRef<Mesh>(null);
  const rightTieRef = useRef<Mesh>(null);
  const tieMatLRef = useRef<MeshStandardMaterial>(null);
  const tieMatRRef = useRef<MeshStandardMaterial>(null);
  const knobLRef = useRef<Mesh>(null);
  const knobRRef = useRef<Mesh>(null);
  const sunbeamMatRef = useRef<MeshBasicMaterial>(null);
  const baseSunOpacityRef = useRef(sky.sunbeamOpacity);
  baseSunOpacityRef.current = sky.sunbeamOpacity;

  const geos = useMemo(() => ({
    leftDrape: createPleatedCurtainGeo('left', drapeW, drapeH, -innerEdgeX, curtainsClosed ? 1 : 0),
    rightDrape: createPleatedCurtainGeo('right', drapeW, drapeH, innerEdgeX, curtainsClosed ? 1 : 0),
    leftTie: createTieBackBandGeo('left', drapeW, drapeH, -innerEdgeX),
    rightTie: createTieBackBandGeo('right', drapeW, drapeH, innerEdgeX)
  }), []);
  useEffect(() => () => {
    geos.leftDrape.dispose(); geos.rightDrape.dispose();
    geos.leftTie.dispose(); geos.rightTie.dispose();
  }, [geos]);

  const glassTex = useMemo(() => createGlassSheenTexture(), []);
  useEffect(() => () => glassTex.dispose(), [glassTex]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const target = curtainsClosed ? 1 : 0;
    const prev = progressRef.current;
    // Critically smooth ~0.45s damped open <-> closed curtain transition
    const k = 1 - Math.exp(-9.6 * dt);
    const next = Math.abs(target - prev) < 0.0008 ? target : prev + (target - prev) * k;
    progressRef.current = next;

    if (next !== prev) {
      updatePleatedCurtainGeo(geos.leftDrape, 'left', drapeW, drapeH, -innerEdgeX, next);
      updatePleatedCurtainGeo(geos.rightDrape, 'right', drapeW, drapeH, innerEdgeX, next);

      for (let i = 0; i < RING_COUNT_PER_SIDE; i++) {
        const lMesh = leftRingRefs.current[i];
        const rMesh = rightRingRefs.current[i];
        if (lMesh) lMesh.position.x = computeCurtainRingX('left', i, RING_COUNT_PER_SIDE, drapeW, -innerEdgeX, next);
        if (rMesh) rMesh.position.x = computeCurtainRingX('right', i, RING_COUNT_PER_SIDE, drapeW, innerEdgeX, next);
      }

      const tieVis = 1 - Math.min(1, next / 0.52);
      const tieSlide = next * 0.16;
      if (leftTieRef.current) { leftTieRef.current.visible = tieVis > 0.02; leftTieRef.current.position.x = -tieSlide; }
      if (rightTieRef.current) { rightTieRef.current.visible = tieVis > 0.02; rightTieRef.current.position.x = tieSlide; }
      if (tieMatLRef.current) tieMatLRef.current.opacity = tieVis;
      if (tieMatRRef.current) tieMatRRef.current.opacity = tieVis;
      if (knobLRef.current) knobLRef.current.scale.setScalar(Math.max(0.001, tieVis));
      if (knobRRef.current) knobRRef.current.scale.setScalar(Math.max(0.001, tieVis));
    }

    if (sunbeamMatRef.current) {
      sunbeamMatRef.current.opacity = baseSunOpacityRef.current * (1 - 0.86 * next);
    }
  });

  const builtInDrapes = (
    <group name="SculptedPleatedCurtains">
      {[-0.74, 0.74].map((bx) => (
        <mesh key={bx} position={[bx, rodY, rodZ / 2]}>
          <boxGeometry args={[0.042, 0.056, rodZ + 0.02]} />
          <meshStandardMaterial color={rodCol} roughness={0.55} />
        </mesh>
      ))}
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
      {RING_INDICES.map((i) => (
        <mesh key={`l_${i}`} ref={(el) => { leftRingRefs.current[i] = el; }} position={[computeCurtainRingX('left', i, RING_COUNT_PER_SIDE, drapeW, -innerEdgeX, progressRef.current), rodY - 0.012, rodZ]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.034, 0.0065, 8, 16]} />
          <meshStandardMaterial color={brassCol} metalness={0.72} roughness={0.28} />
        </mesh>
      ))}
      {RING_INDICES.map((i) => (
        <mesh key={`r_${i}`} ref={(el) => { rightRingRefs.current[i] = el; }} position={[computeCurtainRingX('right', i, RING_COUNT_PER_SIDE, drapeW, innerEdgeX, progressRef.current), rodY - 0.012, rodZ]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.034, 0.0065, 8, 16]} />
          <meshStandardMaterial color={brassCol} metalness={0.72} roughness={0.28} />
        </mesh>
      ))}
      <group position={[0, rodY - 0.03, rodZ + 0.01]}>
        <mesh geometry={geos.leftDrape}>
          <meshStandardMaterial color={drapeCol} vertexColors roughness={0.88} side={2} />
        </mesh>
        <mesh geometry={geos.rightDrape}>
          <meshStandardMaterial color={drapeCol} vertexColors roughness={0.88} side={2} />
        </mesh>
        <mesh ref={leftTieRef} geometry={geos.leftTie} visible={!curtainsClosed}>
          <meshStandardMaterial ref={tieMatLRef} color={tieCol} roughness={0.78} side={2} transparent opacity={curtainsClosed ? 0 : 1} />
        </mesh>
        <mesh ref={rightTieRef} geometry={geos.rightTie} visible={!curtainsClosed}>
          <meshStandardMaterial ref={tieMatRRef} color={tieCol} roughness={0.78} side={2} transparent opacity={curtainsClosed ? 0 : 1} />
        </mesh>
        <mesh ref={knobLRef} position={[-0.775, -0.63 * drapeH, 0.086]} scale={curtainsClosed ? 0.001 : 1}>
          <sphereGeometry args={[0.022, 10, 8]} />
          <meshStandardMaterial color={brassCol} metalness={0.68} roughness={0.3} />
        </mesh>
        <mesh ref={knobRRef} position={[0.775, -0.63 * drapeH, 0.086]} scale={curtainsClosed ? 0.001 : 1}>
          <sphereGeometry args={[0.022, 10, 8]} />
          <meshStandardMaterial color={brassCol} metalness={0.68} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );

  return (
    <>
      <ExteriorParallaxSky
        sky={sky} centerX={win.centerX} centerY={2.15}
        backdropZ={-5.9} starsZ={-5.15} celestialZ={-4.6} cloudZRange={[-4.32, -3.65]}
        backdropWidth={15.6} backdropHeight={7.4} curveRadius={20}
        celestialBaseY={2.34} celestialScale={1.0} cloudScale={1.0} cloudSpanX={4.6} cloudBandY={[1.55, 2.75]}
      />

      <group position={[win.centerX, 0, backZ]}>
        <mesh position={[-winW / 2 - 0.01, winCy, -revealD / 2]}><boxGeometry args={[0.02, winH, revealD]} /><meshStandardMaterial color={revealCol} roughness={0.82} /></mesh>
        <mesh position={[winW / 2 + 0.01, winCy, -revealD / 2]}><boxGeometry args={[0.02, winH, revealD]} /><meshStandardMaterial color={revealCol} roughness={0.82} /></mesh>
        <mesh position={[0, win.bottomY + winH + 0.01, -revealD / 2]}><boxGeometry args={[winW + 0.04, 0.02, revealD]} /><meshStandardMaterial color={revealCol} roughness={0.82} /></mesh>
        <mesh position={[0, win.bottomY - 0.01, -revealD / 2]}><boxGeometry args={[winW + 0.04, 0.02, revealD]} /><meshStandardMaterial color={revealCol} roughness={0.82} /></mesh>
        <mesh position={[-winW / 2 - casingW / 2, winCy, 0.022]}><boxGeometry args={[casingW, winH, 0.046]} /><meshStandardMaterial color={casingCol} roughness={0.56} /></mesh>
        <mesh position={[winW / 2 + casingW / 2, winCy, 0.022]}><boxGeometry args={[casingW, winH, 0.046]} /><meshStandardMaterial color={casingCol} roughness={0.56} /></mesh>
        <mesh position={[0, win.bottomY + winH + casingW / 2, 0.022]}><boxGeometry args={[winW + casingW * 2, casingW, 0.046]} /><meshStandardMaterial color={casingCol} roughness={0.56} /></mesh>
        <mesh position={[-winW / 2 + 0.02, winCy, -0.058]}><boxGeometry args={[0.04, winH - 0.08, 0.036]} /><meshStandardMaterial color={sashCol} roughness={0.58} /></mesh>
        <mesh position={[winW / 2 - 0.02, winCy, -0.058]}><boxGeometry args={[0.04, winH - 0.08, 0.036]} /><meshStandardMaterial color={sashCol} roughness={0.58} /></mesh>
        <mesh position={[0, win.bottomY + winH - 0.02, -0.058]}><boxGeometry args={[winW, 0.04, 0.036]} /><meshStandardMaterial color={sashCol} roughness={0.58} /></mesh>
        <mesh position={[0, win.bottomY + 0.02, -0.058]}><boxGeometry args={[winW, 0.04, 0.036]} /><meshStandardMaterial color={sashCol} roughness={0.58} /></mesh>
        <mesh position={[0, winCy, -0.058]}><boxGeometry args={[0.032, winH - 0.08, 0.03]} /><meshStandardMaterial color={sashCol} roughness={0.56} /></mesh>
        <mesh position={[0, winCy, -0.058]}><boxGeometry args={[winW - 0.08, 0.032, 0.03]} /><meshStandardMaterial color={sashCol} roughness={0.56} /></mesh>
        <mesh position={[0, winCy, -0.072]} renderOrder={0}>
          <planeGeometry args={[winW - 0.06, winH - 0.06]} />
          <meshBasicMaterial map={glassTex} transparent opacity={0.14} depthWrite={false} fog={false} />
        </mesh>
        <mesh position={[0, win.bottomY - 0.03, 0.0]}><boxGeometry args={[winW + 0.24, 0.062, 0.26]} /><meshStandardMaterial color={sillCol} roughness={0.62} /></mesh>
        <mesh position={[0, win.bottomY - 0.082, 0.024]}><boxGeometry args={[winW + 0.14, 0.044, 0.044]} /><meshStandardMaterial color={casingCol} roughness={0.58} /></mesh>

        {/* Clickable Window + Sculpted Pleated Curtains with subtle hover */}
        <SmoothHoverGroup name="WindowCurtainsHit" interactive={interactive} onClick={onToggleCurtains}>
          <mesh position={[0, winCy, 0.04]}>
            <planeGeometry args={[winW + 0.24, winH + 0.18]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <OptionalGlbSlot
            glbPath={curtainDecor?.glbPath}
            label="CustomCurtain"
            scale={curtainDecor?.glbScale}
            offset={curtainDecor?.glbOffset}
            rotationY={curtainDecor?.glbRotationY}
            fallback={builtInDrapes}
          />
        </SmoothHoverGroup>
      </group>

      {/* Soft exterior sunlight / moonlight cast on floorboards (dims smoothly when curtains close) */}
      <mesh position={[win.centerX, 0.009, -1.16]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.42, 1.72]} />
        <meshBasicMaterial ref={sunbeamMatRef} color={sky.sunbeamColor} transparent opacity={sky.sunbeamOpacity * (curtainsClosed ? 0.14 : 1)} depthWrite={false} />
      </mesh>
    </>
  );
}
