import { useEffect, useRef, useState } from 'react';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveRoom } from '../../types/game';

const ROOM_ORDER: readonly ActiveRoom[] = ['house', 'kitchen', 'toilet', 'bedroom'];

interface RoomTransitionOverlayProps {
  activeRoom: ActiveRoom;
  isSleeping: boolean;
  onSwapRoom: (room: ActiveRoom) => void;
}

/**
 * Snappy ~225ms directional whip-swipe room transition with horizontal motion-streak veil.
 * Order (`house -> kitchen -> toilet -> bedroom`): moving right swipes left; moving left swipes right.
 */
export function RoomTransitionOverlay({ activeRoom, isSleeping, onSwapRoom }: RoomTransitionOverlayProps) {
  const [swipe, setSwipe] = useState<{ seq: number; dir: 1 | -1; night: boolean } | null>(null);
  const prevRoomRef = useRef<ActiveRoom>(activeRoom);
  const seqRef = useRef(0);
  const onSwapRef = useRef(onSwapRoom);
  onSwapRef.current = onSwapRoom;

  useEffect(() => {
    if (prevRoomRef.current === activeRoom) return;
    const prevIdx = ROOM_ORDER.indexOf(prevRoomRef.current);
    const nextIdx = ROOM_ORDER.indexOf(activeRoom);
    const dir: 1 | -1 = nextIdx >= prevIdx ? 1 : -1;
    prevRoomRef.current = activeRoom;
    const { swapDelayMs, totalDurationMs } = THEME_CONFIG.roomTransition;

    seqRef.current += 1;
    setSwipe({ seq: seqRef.current, dir, night: isSleeping });

    const swapTimer = window.setTimeout(() => {
      onSwapRef.current(activeRoom);
    }, swapDelayMs);

    const endTimer = window.setTimeout(() => {
      setSwipe(null);
    }, totalDurationMs + 30);

    return () => {
      window.clearTimeout(swapTimer);
      window.clearTimeout(endTimer);
    };
  }, [activeRoom, isSleeping]);

  if (!swipe) return null;
  const rt = THEME_CONFIG.roomTransition;
  const veil = swipe.night ? rt.nightVeil : rt.dayVeil;
  const streak = swipe.night ? rt.streakColorNight : rt.streakColorDay;
  const animClass = swipe.dir === 1 ? 'room-whip-left' : 'room-whip-right';

  return (
    <div
      key={swipe.seq}
      aria-hidden="true"
      className={`pointer-events-none absolute -inset-x-[25%] inset-y-0 z-[15] ${animClass}`}
      style={{
        ['--whip-ms' as string]: `${rt.totalDurationMs}ms`,
        background: `linear-gradient(90deg, transparent 0%, ${veil} 24%, ${streak} 50%, ${veil} 76%, transparent 100%)`,
        filter: 'blur(6px)',
        willChange: 'transform, opacity'
      }}
    >
      <div
        className="absolute inset-y-0 left-[32%] right-[32%]"
        style={{
          background: `linear-gradient(180deg, transparent 0%, ${streak} 48%, transparent 100%)`,
          opacity: 0.45
        }}
      />
    </div>
  );
}
