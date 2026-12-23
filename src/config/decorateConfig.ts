import type { ActiveRoom } from '../types/game';

export interface DecorHotspotDef {
  /** Persisted slot key in `equippedDecorByRoom[room]` and `SHOP_ITEMS`. */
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
 * 3D Furniture Decorate Mode camera framing (slightly wider/centered so all room slots shine)
 * plus per-room hotspot 3D coordinates `[x, y, z]` and labels.
 * All persisted slot keys match `SHOP_ITEMS` and existing Firebase `equippedDecorByRoom` data.
 */
export const DECORATE_CONFIG = {
  camera: {
    position: [0, 1.52, 7.25] as [number, number, number],
    lookAt: [0, 1.0, -0.85] as [number, number, number],
    damping: 6.0
  },
  rooms: {
    house: {
      title: 'Living Room Decor',
      hotspots: [
        { slot: 'windowTheme', label: 'Window', emoji: '\uD83E\uDE9F', position: [-0.56, 1.92, -2.02] },
        { slot: 'lights', label: 'Lights', emoji: '\u2728', position: [0.62, 2.52, -2.02] },
        { slot: 'plant', label: 'Pet Bed', emoji: '\uD83D\uDECF\uFE0F', position: [1.04, 0.58, -1.24] },
        { slot: 'rug', label: 'Rug', emoji: '\uD83E\uDDF6', position: [0, 0.28, 0.22] }
      ]
    },
    kitchen: {
      title: 'Kitchen Decor',
      hotspots: [
        { slot: 'lights', label: 'Lights', emoji: '\uD83D\uDCA1', position: [0, 2.52, -2.02] },
        { slot: 'accent', label: 'Herb Spot', emoji: '\uD83C\uDF3F', position: [-0.36, 0.72, -1.62] },
        { slot: 'counter', label: 'Treat Stand', emoji: '\uD83E\uDDC1', position: [1.0, 1.24, -1.34] },
        { slot: 'rug', label: 'Rug', emoji: '\uD83E\uDDF6', position: [0, 0.28, 0.22] }
      ]
    },
    toilet: {
      title: 'Bathroom Decor',
      hotspots: [
        { slot: 'lights', label: 'Lights', emoji: '\u2728', position: [0, 2.52, -2.02] },
        { slot: 'accent', label: 'Spa Fern', emoji: '\uD83E\uDEB4', position: [-1.56, 0.88, -1.12] },
        { slot: 'shelf', label: 'Candles', emoji: '\uD83D\uDD6F\uFE0F', position: [-0.04, 0.62, -1.58] },
        { slot: 'rug', label: 'Bath Mat', emoji: '\u2601\uFE0F', position: [0, 0.28, 0.22] }
      ]
    },
    bedroom: {
      title: 'Bedroom Decor',
      hotspots: [
        { slot: 'lights', label: 'Lights', emoji: '\uD83C\uDF1F', position: [0, 2.52, -2.02] },
        { slot: 'bed', label: 'Bed', emoji: '\uD83D\uDECF\uFE0F', position: [0.46, 0.58, -1.18] },
        { slot: 'lamp', label: 'Lamp', emoji: '\uD83C\uDF19', position: [1.08, 1.38, -1.32] },
        { slot: 'rug', label: 'Rug', emoji: '\uD83C\uDF0C', position: [0, 0.28, 0.22] }
      ]
    }
  } as Record<ActiveRoom, RoomDecorMeta>
} as const;

