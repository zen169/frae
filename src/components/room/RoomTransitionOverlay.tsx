import { useEffect, useRef, useState } from 'react';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveRoom } from '../../types/game';

const ROOM_ORDER: readonly ActiveRoom[] = ['house', 'kitchen', 'toilet', 'bedroom'];

interface RoomTransitionOverlayProps {
  activeRoom: ActiveRoom;
  isSleeping: boolean;
  onSwapRoom: (room: ActiveRoom, dir: 1 | -1) => void;
}

/**
 * Fast ~250ms horizontal camera whip-swipe smudge synced with `CameraOrbitRig` (`105ms` exit + `145ms` entry).
 * Swaps the room at peak smudge so the camera snaps to the opposite incoming side and glides into place.
 */
export function RoomTransitionOverlay({ activeRoom, isSleeping, onSwapRoom }: RoomTransitionOverlayProps) {
  const [swipe, setSwipe] = useState<{ phase: 'idle' | 'swiping'; seq: number; dir: 1 | -1; night: boolean }>({
    phase: 'idle', seq: 0, dir: 1, night: false
  });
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
    const { exitWhipMs, entryWhipMs } = PET_LAYOUT_CONFIG.roomTransition;
    const totalMs = exitWhipMs + entryWhipMs;

    seqRef.current += 1;
    setSwipe({ phase: 'swiping', seq: seqRef.current, dir, night: isSleeping && activeRoom === 'bedroom' });

    const swapTimer = window.setTimeout(() => {
      onSwapRef.current(activeRoom, dir);
    }, exitWhipMs);

    const endTimer = window.setTimeout(() => {
      setSwipe((prev) => ({ ...prev, phase: 'idle' }));
    }, totalMs + 30);

    return () => {
      window.clearTimeout(swapTimer);
      window.clearTimeout(endTimer);
    };
  }, [activeRoom, isSleeping]);

  // Completely unmount overlay (and its backdrop-filter) while idle so it never sits over WebGL.
  if (swipe.phase === 'idle') return null;
  const rt = THEME_CONFIG.roomTransition;
  const totalMs = PET_LAYOUT_CONFIG.roomTransition.exitWhipMs + PET_LAYOUT_CONFIG.roomTransition.entryWhipMs;
  const veil = swipe.night ? rt.nightVeil : rt.dayVeil;
  const streak = swipe.night ? rt.streakColorNight : rt.streakColorDay;
  const animClass = swipe.dir === 1 ? 'room-whip-left' : 'room-whip-right';

  return (
    <div
      key={swipe.seq}
      aria-hidden="true"
      className={`pointer-events-none absolute -inset-x-[35%] inset-y-0 z-[15] ${animClass}`}
      style={{
        ['--whip-ms' as string]: `${totalMs}ms`,
        background: `linear-gradient(90deg, transparent 0%, ${veil} 18%, ${streak} 48%, ${veil} 82%, transparent 100%)`,
        backdropFilter: 'blur(3px)',
        WebkitBackdropFilter: 'blur(3px)',
        filter: 'blur(8px)',
        willChange: 'transform, opacity'
      }}
    >
      <div
        className="absolute inset-x-0 top-[20%] h-[14%]"
        style={{ background: `linear-gradient(90deg, transparent 0%, ${streak} 50%, transparent 100%)`, opacity: 0.52 }}
      />
      <div
        className="absolute inset-x-0 top-[54%] h-[10%]"
        style={{ background: `linear-gradient(90deg, transparent 0%, ${streak} 46%, transparent 100%)`, opacity: 0.44 }}
      />
      <div
        className="absolute inset-x-0 top-[76%] h-[8%]"
        style={{ background: `linear-gradient(90deg, transparent 0%, ${streak} 52%, transparent 100%)`, opacity: 0.35 }}
      />
    </div>
  );
}
