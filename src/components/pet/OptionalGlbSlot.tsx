import { useEffect, useState, type ReactNode } from 'react';
import type { Object3D } from 'three';
import { disposeObject3D, loadOptionalGlb } from '../../utils/customAssetLoader';

interface OptionalGlbSlotProps {
  glbPath: string | null | undefined;
  label?: string;
  scale?: number | [number, number, number];
  offset?: [number, number, number];
  rotationY?: number;
  fallback: ReactNode;
}

/**
 * Renders an optional custom `.glb` furniture mesh if `glbPath` exists and passes `"glTF"` verification;
 * otherwise renders `fallback` seamlessly. Place inside the slot's click/hover/drag wrapper so interactions stay intact!
 */
export function OptionalGlbSlot({
  glbPath,
  label = 'CustomFurniture',
  scale = 1,
  offset = [0, 0, 0],
  rotationY = 0,
  fallback
}: OptionalGlbSlotProps) {
  const [loaded, setLoaded] = useState<{ url: string; scene: Object3D } | null>(null);

  useEffect(() => {
    if (!glbPath) {
      setLoaded(null);
      return;
    }
    let alive = true;
    let instance: Object3D | null = null;
    void loadOptionalGlb(glbPath, label).then((scene) => {
      if (!alive) {
        if (scene) disposeObject3D(scene, false);
        return;
      }
      instance = scene;
      setLoaded(scene ? { url: glbPath, scene } : null);
    });
    return () => {
      alive = false;
      if (instance) disposeObject3D(instance, false);
    };
  }, [glbPath, label]);

  const activeScene = glbPath && loaded?.url === glbPath ? loaded.scene : null;
  if (!activeScene) return <>{fallback}</>;

  return (
    <group position={offset} rotation={[0, rotationY, 0]} scale={scale}>
      <primitive object={activeScene} />
    </group>
  );
}

