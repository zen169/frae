import type { ActiveRoom } from '../types/game';

export interface DecorHotspotDef {
  /** Persisted slot key in `equippedDecorByRoom[room]` and JSON catalogs. */
  slot: string;
  label: string;
  emoji: string;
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
        { slot: 'wallpaper', label: 'Wallpaper', emoji: '\uD83C\uDFA8', position: [-1.22, 2.38, -2.02] },
        { slot: 'curtain', label: 'Curtain', emoji: '\uD83E\uDE9F', position: [-0.08, 2.02, -2.02] },
        { slot: 'radio', label: 'Radio', emoji: '\uD83D\uDCFB', position: [-1.06, 0.92, -1.34] },
        { slot: 'rug', label: 'Rug', emoji: '\uD83E\uDDF6', position: [-0.15, 0.28, 0.16] },
        { slot: 'floor', label: 'Floor', emoji: '\uD83E\uDEB5', position: [1.05, 0.28, 0.42] }
      ]
    },
    kitchen: {
      title: 'Kitchen Decor',
      hotspots: [
        { slot: 'wallpaper', label: 'Wallpaper', emoji: '\uD83C\uDFA8', position: [0.12, 2.52, -2.02] },
        { slot: 'fridge', label: 'Fridge', emoji: '\uD83E\uDDCA', position: [-1.08, 1.78, -1.28] },
        { slot: 'table', label: 'Table', emoji: '\uD83C\uDF7D\uFE0F', position: [0.98, 1.24, -1.32] },
        { slot: 'bowls', label: 'Bowls', emoji: '\uD83E\uDD63', position: [0.7, 0.34, 0.14] },
        { slot: 'rug', label: 'Rug', emoji: '\uD83E\uDDF6', position: [-0.08, 0.24, 0.22] },
        { slot: 'floor', label: 'Floor', emoji: '\uD83E\uDEB5', position: [1.04, 0.24, 0.72] }
      ]
    },
    toilet: {
      title: 'Bathroom Decor',
      hotspots: [
        { slot: 'shower', label: 'Shower', emoji: '\uD83D\uDEBF', position: [-1.22, 2.3, -0.96] },
        { slot: 'wallpaper', label: 'Wallpaper', emoji: '\uD83C\uDFA8', position: [-0.15, 2.52, -2.02] },
        { slot: 'bathtub', label: 'Bathtub', emoji: '\uD83D\uDEC1', position: [-1.22, 0.92, -1.12] },
        { slot: 'toilet', label: 'Toilet', emoji: '\uD83D\uDEBD', position: [1.28, 1.18, -2.28] },
        { slot: 'rug', label: 'Bath Mat', emoji: '\u2601\uFE0F', position: [-0.08, 0.24, 0.12] },
        { slot: 'floor', label: 'Floor', emoji: '\uD83E\uDEB5', position: [1.04, 0.24, 0.52] }
      ]
    },
    bedroom: {
      title: 'Bedroom Decor',
      hotspots: [
        { slot: 'wallpaper', label: 'Wallpaper', emoji: '\uD83C\uDFA8', position: [0.58, 2.38, -2.02] },
        { slot: 'cabinet', label: 'Cabinet', emoji: '\uD83D\uDEAA', position: [-0.92, 1.72, -1.28] },
        { slot: 'lamp', label: 'Lamp', emoji: '\uD83C\uDF19', position: [1.14, 1.24, -1.32] },
        { slot: 'bed', label: 'Bed', emoji: '\uD83D\uDECF\uFE0F', position: [0.46, 0.56, -1.12] },
        { slot: 'floor', label: 'Floor', emoji: '\uD83E\uDEB5', position: [0.05, 0.26, 0.45] }
      ]
    }
  } as Record<ActiveRoom, RoomDecorMeta>
} as const;
