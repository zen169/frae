import { useEffect, useRef, useState } from 'react';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveRoom } from '../../types/game';

interface RoomTransitionOverlayProps {
  /** Target room chosen by the user. */
  activeRoom: ActiveRoom;
  isSleeping: boolean;
  /** Called at the peak of the soft crossfade veil so the 3D scene swaps seamlessly. */
  onSwapRoom: (room: ActiveRoom) => void;
}

/**
 * Silky ~290ms warm crossfade + soft frosted blur veil when switching rooms.
 * Keeps WebGL mounted while masking the room/lighting swap seamlessly.
 */
export function RoomTransitionOverlay({ activeRoom, isSleeping, onSwapRoom }: RoomTransitionOverlayProps) {
  const [visible, setVisible] = useState(false);
  const [veilIsNight, setVeilIsNight] = useState(isSleeping || activeRoom === 'bedroom');
  const prevRoomRef = useRef<ActiveRoom>(activeRoom);
  const onSwapRef = useRef(onSwapRoom);
  onSwapRef.current = onSwapRoom;

  useEffect(() => {
    if (prevRoomRef.current === activeRoom) return;
    prevRoomRef.current = activeRoom;
    const { swapDelayMs, totalDurationMs } = THEME_CONFIG.roomTransition;

    setVeilIsNight(isSleeping || activeRoom === 'bedroom');
    setVisible(true);

    const swapTimer = window.setTimeout(() => {
      onSwapRef.current(activeRoom);
    }, swapDelayMs);

    const fadeTimer = window.setTimeout(() => {
      setVisible(false);
    }, Math.max(swapDelayMs + 20, totalDurationMs - 160));

    return () => {
      window.clearTimeout(swapTimer);
      window.clearTimeout(fadeTimer);
    };
  }, [activeRoom, isSleeping]);

  const rt = THEME_CONFIG.roomTransition;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[15] transition-opacity ease-in-out"
      style={{
        opacity: visible ? 1 : 0,
        transitionDuration: visible ? `${rt.swapDelayMs}ms` : `${Math.max(120, rt.totalDurationMs - rt.swapDelayMs)}ms`,
        background: veilIsNight
          ? `radial-gradient(circle at 50% 42%, rgba(62, 66, 108, 0.42), ${rt.nightVeil})`
          : `radial-gradient(circle at 50% 42%, rgba(255, 250, 238, 0.48), ${rt.dayVeil})`,
        backdropFilter: visible ? 'blur(6px)' : 'blur(0px)',
        WebkitBackdropFilter: visible ? 'blur(6px)' : 'blur(0px)'
      }}
    />
  );
}

