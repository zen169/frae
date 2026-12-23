import { useEffect, useMemo } from 'react';
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';

interface RoomWindowAndArtProps {
  backZ: number;
  isNight: boolean;
  isSunset: boolean;
  skyColor: string;
  horizonColor: string;
  trimColor: string;
  curtainColor: string;
  showFairyLights: boolean;
  lightsColor?: string;
  lightsGlowColor?: string;
  windowX?: number;
  artX?: number;
}

const BULB_XS = [-2.2, -1.65, -1.1, -0.55, 0, 0.55, 1.1, 1.65, 2.2];
const bulbSagY = (x: number) => -Math.cos((x / 2.2) * (Math.PI / 2)) * 0.24;

/**
 * Arched window (day/sunset/starry moonlit night + curtains + sunbeam),
 * framed heart wall art w/ mini succulent shelf, & optional fairy string lights.
 */
export function RoomWindowAndArt({
  backZ, isNight, isSunset, skyColor, horizonColor, trimColor, curtainColor,
  showFairyLights, lightsColor = '#FFF4B8', lightsGlowColor = '#FFD86B',
  windowX = -0.56, artX = 0.62
}: RoomWindowAndArtProps) {
  const frameCol = isNight ? '#EDE4D8' : '#FFFDF9';

  const wireGeo = useMemo(() => {
    if (!showFairyLights) return null;
    const pts = BULB_XS.map((x) => new Vector3(x, bulbSagY(x) + 0.025, 0));
    return new TubeGeometry(new CatmullRomCurve3(pts), 28, 0.008, 6, false);
  }, [showFairyLights]);
  useEffect(() => () => wireGeo?.dispose(), [wireGeo]);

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
        {/* Sky panes (upper arch + lower pane) */}
        <mesh position={[0, 0.22, 0.018]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.39, 0.39, 0.01, 24]} />
          <meshBasicMaterial color={skyColor} />
        </mesh>
        <mesh position={[0, -0.13, 0.02]}>
          <planeGeometry args={[0.78, 0.62]} />
          <meshBasicMaterial color={horizonColor} />
        </mesh>

        {/* Flat crisp moon + stars OR sun + cloud (never clips mullions at ±45°) */}
        {isNight ? (
          <>
            <mesh position={[0.14, 0.28, 0.026]} scale={[1, 1, 0.12]}>
              <sphereGeometry args={[0.095, 16, 12]} />
              <meshBasicMaterial color="#FFF3BF" toneMapped={false} />
            </mesh>
            <mesh position={[0.19, 0.31, 0.032]} scale={[1, 1, 0.12]}>
              <sphereGeometry args={[0.082, 14, 12]} />
              <meshBasicMaterial color={skyColor} />
            </mesh>
            {[[-0.2, 0.34], [-0.04, 0.4], [-0.18, 0.06], [0.22, 0.02], [0.02, -0.08]].map(([sx, sy], i) => (
              <mesh key={i} position={[sx, sy, 0.028]} scale={[1, 1, 0.2]}>
                <sphereGeometry args={[0.02, 8, 6]} />
                <meshBasicMaterial color="#FFF6C4" />
              </mesh>
            ))}
          </>
        ) : (
          <>
            <mesh position={[0.14, isSunset ? 0.08 : 0.28, 0.026]} scale={[1, 1, 0.12]}>
              <sphereGeometry args={[0.105, 16, 12]} />
              <meshBasicMaterial color="#FFE79E" />
            </mesh>
            <mesh position={[-0.16, 0.14, 0.028]} scale={[1.8, 0.7, 0.15]}>
              <sphereGeometry args={[0.075, 10, 8]} />
              <meshBasicMaterial color="#FFFFFF" />
            </mesh>
          </>
        )}

        {/* Mullions, window sill, & soft draped curtains */}
        <mesh position={[0, 0.08, 0.042]}><boxGeometry args={[0.04, 1.12, 0.026]} /><meshStandardMaterial color={frameCol} roughness={0.6} /></mesh>
        <mesh position={[0, 0.02, 0.042]}><boxGeometry args={[0.84, 0.04, 0.026]} /><meshStandardMaterial color={frameCol} roughness={0.6} /></mesh>
        <mesh position={[0, -0.51, 0.06]}><boxGeometry args={[1.04, 0.07, 0.15]} /><meshStandardMaterial color={trimColor} roughness={0.7} /></mesh>
        {[-0.47, 0.47].map((cx) => (
          <mesh key={cx} position={[cx, 0.06, 0.08]} scale={[0.75, 1, 0.6]}>
            <cylinderGeometry args={[0.11, 0.16, 1.14, 12]} />
            <meshStandardMaterial color={curtainColor} roughness={0.92} />
          </mesh>
        ))}
      </group>

      {/* Soft daylight sunbeam plane */}
      {!isNight && (
        <mesh position={[-0.25, 0.008, -0.45]} rotation={[-Math.PI / 2, 0, -0.18]}>
          <planeGeometry args={[1.3, 2.2]} />
          <meshBasicMaterial color="#FFF4CC" transparent opacity={0.14} depthWrite={false} />
        </mesh>
      )}

      {/* Framed Heart Wall Art + mini wall shelf */}
      <group position={[artX, 1.96, backZ + 0.045]}>
        <mesh><boxGeometry args={[0.62, 0.74, 0.05]} /><meshStandardMaterial color="#B98359" roughness={0.7} /></mesh>
        <mesh position={[0, 0, 0.028]}><planeGeometry args={[0.5, 0.62]} /><meshStandardMaterial color="#FFF3E6" roughness={0.9} /></mesh>
        <mesh position={[-0.065, 0.04, 0.038]}><sphereGeometry args={[0.078, 14, 12]} /><meshStandardMaterial color="#EE8B79" roughness={0.6} /></mesh>
        <mesh position={[0.065, 0.04, 0.038]}><sphereGeometry args={[0.078, 14, 12]} /><meshStandardMaterial color="#EE8B79" roughness={0.6} /></mesh>
        <mesh position={[0, -0.055, 0.038]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.125, 0.125, 0.06]} /><meshStandardMaterial color="#EE8B79" roughness={0.6} /></mesh>
        <mesh position={[0, -0.58, 0.05]}><boxGeometry args={[0.72, 0.055, 0.16]} /><meshStandardMaterial color={trimColor} roughness={0.72} /></mesh>
        <mesh position={[0.18, -0.48, 0.05]}><cylinderGeometry args={[0.06, 0.05, 0.14, 12]} /><meshStandardMaterial color="#D47B56" roughness={0.72} /></mesh>
        <mesh position={[0.18, -0.39, 0.05]}><sphereGeometry args={[0.075, 12, 10]} /><meshStandardMaterial color="#70A87E" roughness={0.78} /></mesh>
      </group>

      {/* Equipped Fairy String Lights + draped cord draped across upper back wall */}
      {showFairyLights && (
        <group position={[0, 2.52, backZ + 0.09]}>
          {wireGeo && (
            <mesh geometry={wireGeo}>
              <meshBasicMaterial color="#6D5340" />
            </mesh>
          )}
          {BULB_XS.map((lx, i) => (
            <group key={i} position={[lx, bulbSagY(lx), 0]}>
              <mesh><sphereGeometry args={[0.042, 10, 8]} /><meshBasicMaterial color={lightsColor} toneMapped={false} /></mesh>
              <mesh><sphereGeometry args={[0.088, 10, 8]} /><meshBasicMaterial color={lightsGlowColor} transparent opacity={0.28} depthWrite={false} toneMapped={false} /></mesh>
            </group>
          ))}
        </group>
      )}
    </>
  );
}

