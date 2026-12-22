import type { Object3D } from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

/**
 * Exports a Three.js hierarchy (FreyaRoot) as a binary .glb preserving all node names and pivots.
 * Clones the hierarchy at a neutral origin/rotation so Blender receives a clean upright asset.
 */
export function exportObjectToGlb(source: Object3D, filename: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const clone = source.clone(true);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.set(1, 1, 1);
    clone.updateMatrixWorld(true);

    const exporter = new GLTFExporter();
    exporter.parse(
      clone,
      (result) => {
        if (!(result instanceof ArrayBuffer)) {
          reject(new Error('Expected binary GLB ArrayBuffer from GLTFExporter.'));
          return;
        }
        const blob = new Blob([result], { type: 'model/gltf-binary' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        resolve();
      },
      (err) => {
        reject(err instanceof Error ? err : new Error(String(err)));
      },
      { binary: true, onlyVisible: false }
    );
  });
}

