import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveRoom, EquippedRoom } from '../../types/game';

interface RoomBackdropProps {
  isSleeping?: boolean;
  activeRoom?: ActiveRoom;
  equippedRoom?: EquippedRoom;
}

/**
 * Subtle warm ambient CSS backdrop behind the 3D WebGL canvas.
 * Matches each room's 3D palette so transitions and WebGL startup stay seamless.
 */
export function RoomBackdrop({ isSleeping = false, activeRoom = 'house' }: RoomBackdropProps) {
  const pal = THEME_CONFIG.rooms3D[activeRoom === 'bedroom' ? (isSleeping ? 'bedroom' : 'bedroomLit') : isSleeping ? 'bedroom' : activeRoom];

  return (
    <div
      className="pointer-events-none absolute inset-0 transition-colors duration-500"
      aria-hidden="true"
      style={{
        background: `linear-gradient(180deg, ${pal.ambientBgTop} 0%, ${pal.ambientBgBottom} 100%)`
      }}
    />
  );
}
