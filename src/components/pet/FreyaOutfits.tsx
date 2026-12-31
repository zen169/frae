import { useEffect, useMemo } from 'react';
import { createPortal } from '@react-three/fiber';
import { DoubleSide, MeshStandardMaterial, type SkinnedMesh } from 'three';
import { getFittedDogShirtAssets } from '../../utils/freyaCustomOutfitGeo';
import { createDogOutfitTexture } from '../../utils/freyaOutfitTextures';
import { createHoodCollarGeometry, createOutfitShellGeometry } from '../../utils/freyaSculptGeometry';
import { createSyncedSkinnedMesh } from '../../utils/freyaSurfaceWrap';

interface OutfitProps {
  id: string;
  color: string;
  accent: string;
  isCustomGlb?: boolean;
  freyaMesh?: SkinnedMesh | null;
}

/**
 * Skin-weighted real dog shirt bound identically to `freya.glb`'s skeleton (`FreyaRig`):
 * hugs neck base, wraps chest/bib between front legs, carves smooth sleeveless armholes
 * with closed ribbed binding trim, covers upper/mid back, and curves higher on underbelly.
 */
function SkinnedDogShirt({ id, color, accent, freyaMesh }: { id: string; color: string; accent: string; freyaMesh: SkinnedMesh }) {
  const isVest = id === 'outfit_vest';
  const isHoodie = id === 'outfit_hoodie';

  const bundle = useMemo(() => {
    const assets = getFittedDogShirtAssets(freyaMesh);
    const tex = createDogOutfitTexture(id, color, accent);
    const shirtMat = new MeshStandardMaterial({
      map: tex,
      roughness: isVest ? 0.52 : 0.88,
      metalness: isVest ? 0.04 : 0.01,
      side: DoubleSide
    });
    const trimMat = new MeshStandardMaterial({
      color: isHoodie ? color : accent,
      roughness: 0.82,
      metalness: 0.01,
      side: DoubleSide
    });
    const shirtMesh = createSyncedSkinnedMesh(assets.shirtGeo, shirtMat, freyaMesh);
    const trimMesh = createSyncedSkinnedMesh(assets.trimGeo, trimMat, freyaMesh);
    const hoodMesh = isHoodie ? createSyncedSkinnedMesh(assets.hoodGeo, trimMat, freyaMesh) : null;
    shirtMesh.name = `FreyaShirt_${id}`;
    trimMesh.name = `FreyaShirtTrim_${id}`;
    if (hoodMesh) hoodMesh.name = `FreyaShirtHood_${id}`;
    return { tex, shirtMat, trimMat, shirtMesh, trimMesh, hoodMesh };
  }, [accent, color, freyaMesh, id, isHoodie, isVest]);

  useEffect(() => () => {
    bundle.tex.dispose();
    bundle.shirtMat.dispose();
    bundle.trimMat.dispose();
  }, [bundle]);

  const targetParent = freyaMesh.parent;
  if (!targetParent) return null;

  return createPortal(
    <group name="FreyaOutfit_Skinned">
      <primitive object={bundle.shirtMesh} />
      <primitive object={bundle.trimMesh} />
      {bundle.hoodMesh && <primitive object={bundle.hoodMesh} />}
    </group>,
    targetParent
  );
}

/**
 * Tailored 3D dog outfits: renders the real sleeveless skin-weighted dog shirt when
 * `freya.glb` is loaded, or falls back gracefully to the built-in template geometry.
 */
export function FreyaOutfitMesh({ id, color, accent, isCustomGlb = false, freyaMesh = null }: OutfitProps) {
  const isVest = id === 'outfit_vest';
  const isHoodie = id === 'outfit_hoodie';

  const geos = useMemo(() => (
    isCustomGlb && freyaMesh
      ? null
      : {
          shell: createOutfitShellGeometry(isVest ? 0.22 : 0.19, isVest ? 0.77 : 0.78, isVest ? 0.018 : 0.015),
          hoodCollar: createHoodCollarGeometry()
        }
  ), [freyaMesh, isCustomGlb, isVest]);

  useEffect(() => () => { geos?.shell.dispose(); geos?.hoodCollar.dispose(); }, [geos]);

  if (isCustomGlb && freyaMesh) {
    return <SkinnedDogShirt id={id} color={color} accent={accent} freyaMesh={freyaMesh} />;
  }
  if (!geos) return null;

  return (
    <group name="FreyaOutfit_Template">
      <mesh geometry={geos.shell}><meshStandardMaterial color={color} roughness={isVest ? 0.52 : 0.88} metalness={0.02} /></mesh>
      <mesh position={[0, 0.008, 0.205]} rotation={[0.14, 0, 0]} scale={[1.02, 1.0, 1]}>
        <torusGeometry args={[0.168, 0.02, 12, 30]} /><meshStandardMaterial color={isHoodie ? color : accent} roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.018, -0.18]} rotation={[0.04, 0, 0]} scale={[1.01, 0.98, 1]}>
        <torusGeometry args={[0.16, 0.019, 12, 30]} /><meshStandardMaterial color={isVest ? color : accent} roughness={0.86} />
      </mesh>
      {!isVest && !isHoodie && (
        <>
          <mesh position={[0, 0.012, 0]} scale={[1.02, 1.01, 1]}>
            <torusGeometry args={[0.168, 0.012, 10, 32]} /><meshStandardMaterial color={accent} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.175, -0.01]} scale={[0.042, 0.016, 0.042]}>
            <sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color={accent} roughness={0.82} />
          </mesh>
        </>
      )}
      {isVest && (
        <>
          {([-0.08, 0.05] as const).map((z, idx) => (
            <mesh key={idx} position={[0, idx === 0 ? 0.018 : 0.006, z]} scale={[1.02, 1.01, 1]}>
              <torusGeometry args={[idx === 0 ? 0.156 : 0.168, 0.016, 10, 30]} /><meshStandardMaterial color={color} roughness={0.48} />
            </mesh>
          ))}
          <mesh position={[0, 0.178, 0.01]} scale={[0.012, 0.01, 0.16]}>
            <sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#F5C451" metalness={0.58} roughness={0.3} />
          </mesh>
        </>
      )}
      {isHoodie && (
        <>
          <mesh geometry={geos.hoodCollar}><meshStandardMaterial color={color} roughness={0.86} /></mesh>
          <mesh position={[0, 0.184, 0.01]} rotation={[Math.PI / 2, 0, Math.PI / 4]}>
            <octahedronGeometry args={[0.032, 0]} /><meshStandardMaterial color={accent} metalness={0.35} roughness={0.35} />
          </mesh>
        </>
      )}
    </group>
  );
}
