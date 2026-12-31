import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { Sparkles } from 'lucide-react';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { LevelUpEvent } from '../../hooks/useGameState';
import { playSound } from '../../utils/sound';

interface LevelUpOverlayProps {
  event: LevelUpEvent;
  toXpProgress: number;
  frameRef: RefObject<HTMLDivElement>;
  levelBadgeRef: RefObject<HTMLButtonElement>;
  soundMuted: boolean;
  hasUnclaimedReward: boolean;
  onJoyPulse: () => void;
  onDone: () => void;
}

type FlightPhase = 'start' | 'flyIn' | 'center' | 'flyOut';
interface RectGeo { endX: number; endY: number; dx: number; dy: number; size: number; }

const RING_RADIUS = 34, RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS, CENTER_SCALE = 1.92;
const SPARKS = [
  { lx: -96, ly: -52, size: 18, color: '#FFE27A', ld: 0 }, { lx: 98, ly: -46, size: 17, color: '#FFF6D6', ld: 40 },
  { lx: -84, ly: 58, size: 15, color: '#63D98C', ld: 80 }, { lx: 88, ly: 54, size: 16, color: '#FFE27A', ld: 60 },
  { lx: -34, ly: -98, size: 16, color: '#FFFFFF', ld: 20 }, { lx: 38, ly: -94, size: 14, color: '#F6C278', ld: 100 },
  { lx: -112, ly: 6, size: 13, color: '#FFF6D6', ld: 90 }, { lx: 112, ly: 8, size: 14, color: '#63D98C', ld: 50 }
] as const;

function measureFlight(frame: HTMLElement | null, badge: HTMLElement | null): RectGeo {
  const fr = frame?.getBoundingClientRect(), br = badge?.getBoundingClientRect();
  const w = fr?.width ?? window.innerWidth, h = fr?.height ?? window.innerHeight;
  const size = br && br.width > 0 ? br.width : 80;
  const startX = fr && br && br.width > 0 ? br.left - fr.left + br.width / 2 : 52;
  const startY = fr && br && br.height > 0 ? br.top - fr.top + br.height / 2 : 54;
  const endX = w / 2, endY = h * 0.43;
  return { endX, endY, dx: startX - endX, dy: startY - endY, size };
}

/** 60fps FLIP Level Circle animation: flies from Top-Left HUD -> center -> back to HUD. */
export function LevelUpOverlay({
  event, toXpProgress, frameRef, levelBadgeRef, soundMuted, hasUnclaimedReward, onJoyPulse, onDone
}: LevelUpOverlayProps) {
  const g = THEME_CONFIG.gameHud, cozy = THEME_CONFIG.cozyPalette;
  const [phase, setPhase] = useState<FlightPhase>('start');
  const [shownLevel, setShownLevel] = useState(event.fromLevel);
  const [ringPct, setRingPct] = useState(event.fromXpProgress);
  const [geo, setGeo] = useState<RectGeo>(() => measureFlight(frameRef.current, levelBadgeRef.current));
  const timersRef = useRef<number[]>([]), exitingRef = useRef(false), onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const startExit = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setGeo(measureFlight(frameRef.current, levelBadgeRef.current));
    setRingPct(Math.max(0, Math.min(1, toXpProgress)));
    setPhase('flyOut');
    timersRef.current.push(window.setTimeout(() => onDoneRef.current(), 360));
  }, [frameRef, levelBadgeRef, toXpProgress]);

  useLayoutEffect(() => {
    exitingRef.current = false;
    setShownLevel(event.fromLevel);
    setRingPct(event.fromXpProgress);
    setGeo(measureFlight(frameRef.current, levelBadgeRef.current));
    setPhase('start');

    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => { setPhase('flyIn'); setRingPct(1); });
    });
    playSound('levelup', soundMuted);
    onJoyPulse();
    timersRef.current.push(
      window.setTimeout(() => setPhase('center'), 340),
      window.setTimeout(() => setShownLevel(event.toLevel), 480),
      window.setTimeout(() => startExit(), 1780)
    );
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.id]);

  const atCenter = phase === 'flyIn' || phase === 'center', showBurst = phase === 'center';
  const dashOffset = RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, ringPct)));
  const circleTransform = atCenter
    ? `translate3d(0px, 0px, 0) scale(${CENTER_SCALE})`
    : `translate3d(${geo.dx}px, ${geo.dy}px, 0) scale(1)`;
  const circleTransition = phase === 'start' ? 'none'
    : phase === 'flyOut' ? 'transform 340ms cubic-bezier(0.4, 0, 0.2, 1)'
      : 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)';

  return (
    <div
      role="status" aria-live="polite" aria-label={`Freya reached level ${event.toLevel}`}
      onClick={startExit} className="absolute inset-0 z-[60] cursor-pointer overflow-hidden"
    >
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: atCenter ? 1 : 0,
          background: 'radial-gradient(circle at 50% 43%, rgba(255,222,148,0.22) 0%, rgba(56,34,20,0.46) 72%)',
          backdropFilter: atCenter ? 'blur(2px)' : 'none'
        }}
      />

      {showBurst && (
        <div className="pointer-events-none absolute" style={{ left: geo.endX, top: geo.endY }}>
          <div
            className="lvlup-halo absolute h-[240px] w-[240px] rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(255,223,128,0.72) 0%, rgba(246,194,120,0.22) 48%, transparent 74%)' }}
          />
          {SPARKS.map((s, i) => (
            <svg
              key={i} viewBox="0 0 24 24" className="lvlup-spark absolute"
              style={{ width: s.size, height: s.size, color: s.color, '--lx': `${s.lx}px`, '--ly': `${s.ly}px`, '--ld': `${s.ld}ms` } as CSSProperties}
            >
              <path fill="currentColor" d="M12 1l2.8 7.7L22.5 11.5l-7.7 2.8L12 22l-2.8-7.7L1.5 11.5l7.7-2.8z" />
            </svg>
          ))}
        </div>
      )}

      <div
        className="pointer-events-none absolute flex items-center justify-center rounded-full"
        style={{
          left: geo.endX - geo.size / 2, top: geo.endY - geo.size / 2,
          width: geo.size, height: geo.size,
          transformOrigin: 'center', transform: circleTransform, transition: circleTransition,
          willChange: 'transform',
          filter: atCenter ? 'drop-shadow(0 12px 26px rgba(74,40,14,0.45))' : 'drop-shadow(0 6px 12px rgba(74,52,40,0.30))'
        }}
      >
        <svg viewBox="0 0 80 80" className="absolute inset-0 h-full w-full -rotate-90">
          <circle cx="40" cy="40" r={RING_RADIUS} fill="rgba(51, 34, 25, 0.56)" stroke={g.xpTrack} strokeWidth="7.5" />
          <circle
            cx="40" cy="40" r={RING_RADIUS} fill="none"
            stroke={showBurst ? '#5CE08C' : g.xpFill} strokeWidth="7.5" strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE} strokeDashoffset={dashOffset}
            className="transition-all duration-300"
          />
        </svg>
        <div className="glossy-circle relative flex h-[56px] w-[56px] items-center justify-center sm:h-[59px] sm:w-[59px]" style={{ background: g.levelBg }}>
          <span className="glossy-sheen" />
          <span key={shownLevel} className={`game-icon-shadow relative z-10 text-[28px] font-bold leading-none sm:text-[30px] ${shownLevel === event.toLevel ? 'lvlup-num-pop' : ''}`} style={{ color: cozy.cream }}>
            {shownLevel}
          </span>
        </div>
      </div>

      {showBurst && (
        <div className="lvlup-ribbon-pop pointer-events-none absolute left-1/2 flex flex-col items-center gap-1.5" style={{ top: geo.endY + geo.size * 0.98 + 18 }}>
          <div
            className="flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-[#FFF6DF] px-5 py-1.5 text-[16px] font-extrabold text-white shadow-xl"
            style={{ background: 'linear-gradient(180deg, #F6B856 0%, #DA8122 100%)' }}
          >
            <Sparkles className="h-4 w-4 text-[#FFF7D6]" /> Freya Leveled Up! <Sparkles className="h-4 w-4 text-[#FFF7D6]" />
          </div>
          {hasUnclaimedReward && (
            <span className="whitespace-nowrap rounded-full border border-[#8CE2A9] bg-[#2D9B52]/95 px-3 py-0.5 text-[11px] font-bold text-white shadow-md">
              Reward ready in Level Pass!
            </span>
          )}
        </div>
      )}
    </div>
  );
}
