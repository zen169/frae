import type { ActiveRoom } from '../types/game';

export interface DecorHotspotDef {
  /** Persisted slot key in `equippedDecorByRoom[room]` and JSON catalogs. */
  slot: string;
  label: string;
  iconPath: string;
  position: [number, number, number];
}

export interface RoomDecorMeta {
  title: string;
  hotspots: readonly DecorHotspotDef[];
}

/**
 * 3D Furniture & Surface Decorate Mode camera framing + per-room hotspot 3D coordinates.
 * All slot keys map directly to `src/data/furnitureCatalog.json` and `src/data/surfacesCatalog.json`.
 */
export const DECORATE_CONFIG = {
  camera: {
    position: [0, 1.56, 7.65] as [number, number, number],
    lookAt: [0, 1.0, -0.85] as [number, number, number],
    damping: 6.0
  },
  rooms: {
    house: {
      title: 'Living Room Decor',
      hotspots: [
        { slot: 'wallpaper', label: 'Wallpaper', iconPath: '/assets/icons/decor_wallpaper.svg', position: [1.14, 2.38, -2.02] },
        { slot: 'curtain', label: 'Curtain', iconPath: 'lucide:window', position: [0.72, 1.98, -1.92] },
        { slot: 'radio', label: 'Radio', iconPath: 'lucide:radio', position: [-1.06, 0.92, -1.34] },
        { slot: 'rug', label: 'Rug', iconPath: '/assets/icons/decor_furniture.svg', position: [-0.15, 0.28, 0.16] },
        { slot: 'floor', label: 'Floor', iconPath: '/assets/icons/decor_floor.svg', position: [1.05, 0.28, 0.42] }
      ]
    },
    kitchen: {
      title: 'Kitchen Decor',
      hotspots: [
        { slot: 'wallpaper', label: 'Wallpaper', iconPath: '/assets/icons/decor_wallpaper.svg', position: [0.12, 2.52, -2.02] },
        { slot: 'fridge', label: 'Fridge', iconPath: 'lucide:fridge', position: [-1.08, 1.78, -1.28] },
        { slot: 'table', label: 'Table', iconPath: 'lucide:utensils', position: [0.98, 1.24, -1.32] },
        { slot: 'bowls', label: 'Bowls', iconPath: '/assets/foods/kibble.svg', position: [0.7, 0.34, 0.14] },
        { slot: 'rug', label: 'Rug', iconPath: '/assets/icons/decor_furniture.svg', position: [-0.08, 0.24, 0.22] },
        { slot: 'floor', label: 'Floor', iconPath: '/assets/icons/decor_floor.svg', position: [1.04, 0.24, 0.72] }
      ]
    },
    toilet: {
      title: 'Bathroom Decor',
      hotspots: [
        { slot: 'shower', label: 'Shower', iconPath: 'lucide:shower', position: [-1.22, 2.3, -0.96] },
        { slot: 'wallpaper', label: 'Wallpaper', iconPath: '/assets/icons/decor_wallpaper.svg', position: [-0.26, 2.52, -2.02] },
        { slot: 'bathtub', label: 'Bathtub', iconPath: 'lucide:bath', position: [-1.22, 0.92, -1.12] },
        { slot: 'toilet', label: 'Toilet', iconPath: 'lucide:droplets', position: [1.24, 1.24, -2.65] },
        { slot: 'rug', label: 'Bath Mat', iconPath: 'lucide:cloud', position: [-0.08, 0.24, 0.12] },
        { slot: 'floor', label: 'Floor', iconPath: '/assets/icons/decor_floor.svg', position: [1.04, 0.24, 0.52] }
      ]
    },
    bedroom: {
      title: 'Bedroom Decor',
      hotspots: [
        { slot: 'wallpaper', label: 'Wallpaper', iconPath: '/assets/icons/decor_wallpaper.svg', position: [0.58, 2.38, -2.02] },
        { slot: 'cabinet', label: 'Cabinet', iconPath: 'lucide:door', position: [-0.92, 1.72, -1.28] },
        { slot: 'lamp', label: 'Lamp', iconPath: 'lucide:moon', position: [1.14, 1.24, -1.32] },
        { slot: 'bed', label: 'Bed', iconPath: 'lucide:bed', position: [0.46, 0.56, -1.12] },
        { slot: 'floor', label: 'Floor', iconPath: '/assets/icons/decor_floor.svg', position: [0.05, 0.26, 0.45] }
      ]
    }
  } as Record<ActiveRoom, RoomDecorMeta>
} as const;
