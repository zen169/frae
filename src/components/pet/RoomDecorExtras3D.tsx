import type { ActiveRoom, RoomDecorMap } from '../../types/game';

interface RoomDecorExtras3DProps {
  activeRoom: ActiveRoom;
  roomDecor: RoomDecorMap;
  interactive: boolean;
  onClickKitchenStand: () => void;
}

/**
 * Deprecated room extras (`kitchen_plant_herbs`, `toilet_plant_fern`, `kitchen_cake_stand`,
 * `toilet_candles`, fairy lights) removed cleanly in v0.35.0.
 */
export function RoomDecorExtras3D(_props: RoomDecorExtras3DProps) {
  return null;
}
