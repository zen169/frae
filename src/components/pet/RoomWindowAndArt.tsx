import type { ManilaSkyState } from '../../utils/manilaSky';
import type { FurnitureItemDef } from '../../utils/catalogLoaders';
import { OptionalGlbSlot } from './OptionalGlbSlot';

interface RoomWindowAndArtProps {
  backZ: number;
  sky: ManilaSkyState;
  trimColor: string;
  curtainColor: string;
  curtainDecor?: FurnitureItemDef | null;
  windowX?: number;
}

const STAR_COORDS: readonly [number, number][] = [
  [-0.22, 0.34],
  [-0.04, 0.42],
  [-0.19, 0.08],
  [0.24, 0.03],
  [0.03, -0.09],
  [-0.25, -0.18]
];

/**
 * Arched window synced to real-time `Asia/Manila` sky (`dawn`, `day`, `sunset`, `night`),
 * soft floor light cast, and JSON-customizable drapes.
 * (Wall art frames, mini succulent shelf, and fairy string lights removed cleanly.)
 */
export function RoomWindowAndArt({
  backZ,
  sky,
  trimColor,
  curtainColor,
  curtainDecor = null,
  windowX = -0.56
}: RoomWindowAndArtProps) {
  const isNight = sky.phase === 'night';
  const isWarmGlow = sky.phase === 'dawn' || sky.phase === 'sunset';
  const frameCol = isNight ? '#EAE2D8' : '#FFFDF9';
  const resolvedCurtain = curtainDecor?.color ?? curtainColor;
  const resolvedTrim = curtainDecor?.trimColor ?? trimColor;

  const builtInDrapes = (
    <>
      {[-0.47, 0.47].map((cx) => (
        <mesh key={cx} position={[cx, 0.06, 0.08]} scale={[0.75, 1, 0.6]}>
          <cylinderGeometry args={[0.11, 0.16, 1.14, 12]} />
          <meshStandardMaterial color={resolvedCurtain} roughness={0.92} />
        </mesh>
      ))}
    </>
  );

  return (
    <>
      {/* Arched Window on back wall */}
      <group position={[windowX, 1.84, backZ + 0.045]}>
        <mesh position={[0, 0.22, -0.01]}>
          <cylinderGeometry args={[0.46, 0.46, 0.05, 24]} />
          <meshStandardMaterial color={frameCol} roughness={0.62} />
        </mesh>
        <mesh position={[0, -0.14, -0.01]}>
          <boxGeometry args={[0.92, 0.72, 0.05]} />
          <meshStandardMaterial color={frameCol} roughness={0.62} />
        </mesh>

        {/* Sky panes (upper arch + lower horizon) */}
        <mesh position={[0, 0.22, 0.018]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.39, 0.39, 0.01, 24]} />
          <meshBasicMaterial color={sky.skyTop} />
        </mesh>
        <mesh position={[0, -0.13, 0.02]}>
          <planeGeometry args={[0.78, 0.62]} />
          <meshBasicMaterial color={sky.skyBottom} />
        </mesh>

        {/* Real-time Manila celestial layer */}
        {isNight ? (
          <>
            {/* Glowing crescent moon + halo */}
            <mesh position={[0.13, 0.28, 0.024]} scale={[1, 1, 0.1]}>
              <sphereGeometry args={[0.165, 16, 12]} />
              <meshBasicMaterial color="#FFF3BF" transparent opacity={0.2} depthWrite={false} toneMapped={false} />
            </mesh>
            <mesh position={[0.13, 0.28, 0.026]} scale={[1, 1, 0.12]}>
              <sphereGeometry args={[0.095, 16, 12]} />
              <meshBasicMaterial color={sky.sunColor} toneMapped={false} />
            </mesh>
            <mesh position={[0.18, 0.31, 0.032]} scale={[1, 1, 0.12]}>
              <sphereGeometry args={[0.082, 14, 12]} />
              <meshBasicMaterial color={sky.skyTop} />
            </mesh>
            {STAR_COORDS.map(([sx, sy], i) => (
              <mesh key={i} position={[sx, sy, 0.028]} scale={[1, 1, 0.2]}>
                <sphereGeometry args={[i % 2 === 0 ? 0.021 : 0.015, 8, 6]} />
                <meshBasicMaterial color="#FFF7CC" toneMapped={false} />
              </mesh>
            ))}
          </>
        ) : (
          <>
            {isWarmGlow && (
              <mesh position={[0.14, sky.sunY, 0.024]} scale={[1, 1, 0.08]}>
                <sphereGeometry args={[0.21, 16, 12]} />
                <meshBasicMaterial color={sky.sunColor} transparent opacity={0.28} depthWrite={false} toneMapped={false} />
              </mesh>
            )}
            <mesh position={[0.14, sky.sunY, 0.026]} scale={[1, 1, 0.12]}>
              <sphereGeometry args={[isWarmGlow ? 0.118 : 0.105, 16, 12]} />
              <meshBasicMaterial color={sky.sunColor} toneMapped={false} />
            </mesh>
            <mesh position={[-0.16, 0.16, 0.028]} scale={[1.8, 0.7, 0.15]}>
              <sphereGeometry args={[0.072, 10, 8]} />
              <meshBasicMaterial color={sky.cloudColor} />
            </mesh>
          </>
        )}

        {/* Mullions & sill */}
        <mesh position={[0, 0.08, 0.042]}>
          <boxGeometry args={[0.04, 1.12, 0.026]} />
          <meshStandardMaterial color={frameCol} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.02, 0.042]}>
          <boxGeometry args={[0.84, 0.04, 0.026]} />
          <meshStandardMaterial color={frameCol} roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.51, 0.06]}>
          <boxGeometry args={[1.04, 0.07, 0.15]} />
          <meshStandardMaterial color={resolvedTrim} roughness={0.7} />
        </mesh>

        {/* Draped Curtains (optional custom .glb swap supported) */}
        <OptionalGlbSlot
          glbPath={curtainDecor?.glbPath}
          label="CustomCurtain"
          scale={curtainDecor?.glbScale}
          offset={curtainDecor?.glbOffset}
          rotationY={curtainDecor?.glbRotationY}
          fallback={builtInDrapes}
        />
      </group>

      {/* Soft exterior light cast across floor */}
      <mesh position={[windowX * 0.45, 0.008, -0.45]} rotation={[-Math.PI / 2, 0, -0.18]}>
        <planeGeometry args={[1.3, 2.2]} />
        <meshBasicMaterial
          color={sky.sunbeamColor}
          transparent
          opacity={sky.sunbeamOpacity}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}
