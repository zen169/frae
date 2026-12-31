import { useCallback, useEffect, useRef, useState } from 'react';
import { Leaf, Timer } from 'lucide-react';
import {
  calcSqueakyPopCoins, getSqueakyComboMult, SQUEAKY_POP_CONFIG, type SqueakyItemDef
} from '../../config/arcadeConfig';
import { FOOD_ICON_PATHS, GAME_ICONS, MINIGAME_ICON_PATHS } from '../../utils/iconRegistry';
import { playSound } from '../../utils/sound';
import { GameIcon } from '../shared/GameIcon';
import { SoloWinCard } from './SoloWinCard';

interface SqueakyPopGameProps {
  soundMuted: boolean;
  onReportHud: (label: string, value: string) => void;
  onFinishRound: (scoreOrWins: number, coinsEarned: number, happinessGain: number, activityMessage: string) => { coinsEarned: number; xpEarned: number; happinessGained: number };
  onExit: () => void;
}

interface ActiveSlot { uid: number; item: SqueakyItemDef; tapped: boolean; }
interface FloatPop { id: number; bush: number; text: string; bad: boolean; }

function pickItem(): SqueakyItemDef {
  const pool = SQUEAKY_POP_CONFIG.items;
  const total = pool.reduce((sum, it) => sum + it.weight, 0);
  let r = Math.random() * total;
  for (const it of pool) { r -= it.weight; if (r <= 0) return it; }
  return pool[0];
}

/** 30-second 6-bush garden pop game w/ combos (`x1/x2/x3`), floating popups & hazard penalties. */
export function SqueakyPopGame({ soundMuted, onReportHud, onFinishRound, onExit }: SqueakyPopGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  const [timeLeft, setTimeLeft] = useState<number>(SQUEAKY_POP_CONFIG.durationSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [slots, setSlots] = useState<(ActiveSlot | null)[]>(() => Array(SQUEAKY_POP_CONFIG.bushCount).fill(null));
  const [floats, setFloats] = useState<FloatPop[]>([]);
  const [shakeBush, setShakeBush] = useState<number | null>(null);
  const [summary, setSummary] = useState<{ coins: number; xp: number; happy: number; finalScore: number } | null>(null);

  const uidRef = useRef(0);
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const endAtRef = useRef(0);
  const slotsRef = useRef<(ActiveSlot | null)[]>(slots);
  const spawnTimerRef = useRef<number | null>(null);
  const tickTimerRef = useRef<number | null>(null);
  const claimedRef = useRef(false);
  slotsRef.current = slots;

  const stopLoops = useCallback(() => {
    if (spawnTimerRef.current !== null) { window.clearTimeout(spawnTimerRef.current); spawnTimerRef.current = null; }
    if (tickTimerRef.current !== null) { window.clearInterval(tickTimerRef.current); tickTimerRef.current = null; }
  }, []);

  useEffect(() => () => stopLoops(), [stopLoops]);
  useEffect(() => { onReportHud('Score', `${score.toLocaleString()}`); }, [score, onReportHud]);

  const endRound = useCallback(() => {
    if (claimedRef.current) return;
    claimedRef.current = true;
    stopLoops();
    setSlots(Array(SQUEAKY_POP_CONFIG.bushCount).fill(null));
    const finalScore = Math.max(0, scoreRef.current);
    const coins = calcSqueakyPopCoins(finalScore);
    const happy = coins > 0 ? SQUEAKY_POP_CONFIG.happiness : Math.round(SQUEAKY_POP_CONFIG.happiness * 0.4);
    const msg = coins > 0 ? `scored ${finalScore} in Squeaky Pop (+\u20B1${coins})` : `tried Squeaky Pop (${finalScore} pts)`;
    const res = onFinishRound(finalScore, coins, happy, msg);
    playSound(coins > 0 ? 'levelup' : 'tap', soundMuted);
    setSummary({ coins: res.coinsEarned, xp: res.xpEarned, happy: res.happinessGained, finalScore });
    setPhase('done');
  }, [onFinishRound, soundMuted, stopLoops]);

  const startRound = useCallback(() => {
    stopLoops();
    claimedRef.current = false;
    scoreRef.current = 0; streakRef.current = 0;
    const empty = Array<ActiveSlot | null>(SQUEAKY_POP_CONFIG.bushCount).fill(null);
    slotsRef.current = empty;
    setScore(0); setStreak(0); setSlots(empty); setFloats([]); setSummary(null);
    setTimeLeft(SQUEAKY_POP_CONFIG.durationSec);
    endAtRef.current = Date.now() + SQUEAKY_POP_CONFIG.durationSec * 1000;
    setPhase('playing');
    playSound('tap', soundMuted);

    tickTimerRef.current = window.setInterval(() => {
      const rem = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setTimeLeft(rem);
      if (Date.now() >= endAtRef.current) endRound();
    }, 150);

    const scheduleSpawn = () => {
      if (Date.now() >= endAtRef.current) return;
      const elapsedSec = SQUEAKY_POP_CONFIG.durationSec - Math.max(0, (endAtRef.current - Date.now()) / 1000);
      const delay = Math.max(SQUEAKY_POP_CONFIG.minSpawnMs, SQUEAKY_POP_CONFIG.baseSpawnMs - elapsedSec * SQUEAKY_POP_CONFIG.spawnRampPerSec);

      const cur = slotsRef.current;
      const activeCount = cur.filter(Boolean).length;
      if (activeCount < SQUEAKY_POP_CONFIG.maxSimultaneous) {
        const emptyIdx = cur.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
        if (emptyIdx.length > 0) {
          const bushIdx = emptyIdx[Math.floor(Math.random() * emptyIdx.length)];
          const item = pickItem();
          uidRef.current += 1;
          const uid = uidRef.current;
          setSlots((prev) => { const n = [...prev]; n[bushIdx] = { uid, item, tapped: false }; return n; });
          window.setTimeout(() => {
            setSlots((prev) => (prev[bushIdx]?.uid === uid ? prev.map((v, i) => (i === bushIdx ? null : v)) : prev));
          }, item.showMs);
        }
      }
      spawnTimerRef.current = window.setTimeout(scheduleSpawn, delay);
    };
    scheduleSpawn();
  }, [endRound, soundMuted, stopLoops]);

  const tapBush = (idx: number) => {
    if (phase !== 'playing') return;
    const active = slotsRef.current[idx];
    if (!active || active.tapped) return;
    const popId = ++uidRef.current;
    setSlots((prev) => prev.map((s, i) => (i === idx && s ? { ...s, tapped: true } : s)));
    window.setTimeout(() => setSlots((prev) => (prev[idx]?.uid === active.uid ? prev.map((v, i) => (i === idx ? null : v)) : prev)), 90);

    if (active.item.hazard) {
      streakRef.current = 0;
      scoreRef.current = Math.max(0, scoreRef.current + active.item.points);
      setStreak(0); setScore(scoreRef.current); setShakeBush(idx);
      setFloats((f) => [...f.slice(-5), { id: popId, bush: idx, text: 'Oops! -15', bad: true }]);
      playSound('hazard', soundMuted);
      window.setTimeout(() => setShakeBush((b) => (b === idx ? null : b)), 280);
    } else {
      streakRef.current += 1;
      const mult = getSqueakyComboMult(streakRef.current);
      const pts = active.item.points * mult;
      scoreRef.current += pts;
      setStreak(streakRef.current); setScore(scoreRef.current);
      setFloats((f) => [...f.slice(-5), { id: popId, bush: idx, text: mult > 1 ? `+${pts} x${mult}` : `+${pts}`, bad: false }]);
      playSound(active.item.id === 'crown' ? 'catch' : 'squeak_pop', soundMuted);
    }
    window.setTimeout(() => setFloats((f) => f.filter((p) => p.id !== popId)), 640);
  };

  const comboMult = getSqueakyComboMult(streak);
  const estCoins = calcSqueakyPopCoins(score);

  return (
    <div className="flex flex-col items-center px-3.5 pb-3.5 pt-2.5" style={{ touchAction: 'manipulation' }}>
      <div className="mb-2 flex w-full max-w-[330px] items-center justify-between gap-1.5 text-[11px] font-extrabold tabular-nums">
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${timeLeft <= 6 && phase === 'playing' ? 'bg-[#FFE0DC] text-[#A8382A]' : 'bg-[#FFF0CF] text-[#8A5B14]'}`}>
          <Timer className="h-3 w-3" strokeWidth={2.5} />
          <span>{timeLeft}s</span>
        </span>
        <span className={`rounded-full px-2.5 py-0.5 ${comboMult > 1 ? 'bg-[#FFE3EC] text-[#A43C5D]' : 'bg-[#EFE4D6] text-[#7A5B43]'}`}>
          Combo x{comboMult}
        </span>
        <span className="rounded-full bg-[#E6F5E9] px-2.5 py-0.5 text-[#216B4C]">
          {'\u20B1'}{estCoins}
        </span>
      </div>

      {/* 3×2 Garden Bush Grid */}
      <div className="grid w-full max-w-[330px] grid-cols-3 gap-2.5 rounded-[24px] border-2 border-[#8FB578] bg-[#D8EFC7] p-3 shadow-inner">
        {slots.map((slot, idx) => {
          const pop = floats.find((f) => f.bush === idx);
          const visible = Boolean(slot && !slot.tapped);
          return (
            <button
              key={idx} type="button" onClick={() => tapBush(idx)}
              style={{ touchAction: 'manipulation' }}
              aria-label={slot ? `Pop ${slot.item.label}` : 'Empty bush'}
              className={`relative flex h-[92px] flex-col items-center justify-end overflow-hidden rounded-2xl border-2 border-[#82B070] bg-gradient-to-b from-[#BCE4A8] to-[#87C478] active:scale-95 ${
                shakeBush === idx ? 'squeaky-shake' : ''
              }`}
            >
              <span
                className="pointer-events-none absolute bottom-6 flex items-center justify-center transition-transform duration-150 ease-out"
                style={{ transform: visible ? 'translateY(0%)' : 'translateY(115%)' }}
              >
                {slot && <GameIcon src={slot.item.iconPath} size={46} />}
              </span>
              {/* Front bush lip mask */}
              <div className="pointer-events-none relative z-10 flex h-8 w-full items-center justify-center rounded-t-[18px] bg-[#4C8F4B] shadow-inner">
                <Leaf className="h-4 w-4 text-[#A9E8A0] opacity-75" strokeWidth={2.2} />
              </div>
              {pop && (
                <span
                  key={pop.id}
                  className={`squeaky-float pointer-events-none absolute left-1/2 top-5 z-20 whitespace-nowrap text-[12px] font-extrabold drop-shadow-sm ${
                    pop.bad ? 'text-[#C23426]' : 'text-[#206B47]'
                  }`}
                >
                  {pop.text}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {phase === 'ready' && (
        <div className="mt-2.5 w-full max-w-[330px] text-center">
          <p className="flex flex-wrap items-center justify-center gap-1 text-[11px] font-bold text-[#7A5B43]">
            <span>Tap</span>
            <GameIcon src={MINIGAME_ICON_PATHS.duck} size={15} /><span>+10</span>
            <GameIcon src={FOOD_ICON_PATHS.bone} size={15} /><span>+15</span>
            <GameIcon src={GAME_ICONS.crown} size={15} /><span>+30</span>
            <span>&mdash; dodge</span>
            <GameIcon src={MINIGAME_ICON_PATHS.bee} size={15} />
            <GameIcon src={MINIGAME_ICON_PATHS.chili} size={15} />
          </p>
          <button
            type="button" onClick={startRound}
            className="mt-2 w-full rounded-xl py-2.5 text-[13px] font-extrabold text-white shadow-sm active:scale-[0.97]"
            style={{ background: 'linear-gradient(180deg, #5FD184 0%, #2F9E54 100%)' }}
          >
            Start 30s Rush!
          </button>
        </div>
      )}

      {phase === 'playing' && (
        <p className="mt-2 text-center text-[11px] font-bold text-[#7A5B43]">Fast taps build x2 &amp; x3 combos!</p>
      )}

      {phase === 'done' && summary && (
        <SoloWinCard
          headline="Time\u2019s Up!" detail={`Final Score: ${summary.finalScore.toLocaleString()} pts`}
          coins={summary.coins} happy={summary.happy} xp={summary.xp}
          primaryLabel="Play Again" onPrimary={startRound} onExit={onExit}
        />
      )}
    </div>
  );
}

