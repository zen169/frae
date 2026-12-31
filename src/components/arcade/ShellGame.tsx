import { useCallback, useEffect, useRef, useState } from 'react';
import { calcShellGameCoins, getShellRoundParams, SHELL_GAME_CONFIG } from '../../config/arcadeConfig';
import { FOOD_ICON_PATHS, MINIGAME_ICON_PATHS } from '../../utils/iconRegistry';
import { playSound } from '../../utils/sound';
import { GameIcon } from '../shared/GameIcon';
import { SoloWinCard } from './SoloWinCard';

interface ShellGameProps {
  soundMuted: boolean;
  onReportHud: (label: string, value: string) => void;
  onFinishRound: (scoreOrWins: number, coinsEarned: number, happinessGain: number, activityMessage: string) => { coinsEarned: number; xpEarned: number; happinessGained: number };
  onExit: () => void;
}

type ShellPhase = 'reveal' | 'ready_shuffle' | 'shuffle' | 'pick' | 'round_win' | 'lost' | 'summary';
interface SummaryData { coins: number; xp: number; happy: number; headline: string; detail: string; }

/** 3-bowl cozy Shell Game with smooth gliding horizontal-arc shuffles & streak cash-out (`₱0` if missed on Rd 1). */
export function ShellGame({ soundMuted, onReportHud, onFinishRound, onExit }: ShellGameProps) {
  const [round, setRound] = useState(1);
  const [clearedRounds, setClearedRounds] = useState(0);
  const [positions, setPositions] = useState<[number, number, number]>([0, 1, 2]);
  const [arcs, setArcs] = useState<[number, number, number]>([0, 0, 0]);
  const [boneBowl, setBoneBowl] = useState(() => Math.floor(Math.random() * 3));
  const [lifted, setLifted] = useState<number[]>([]);
  const [pickedWrong, setPickedWrong] = useState<number | null>(null);
  const [phase, setPhase] = useState<ShellPhase>('reveal');
  const [swapMs, setSwapMs] = useState<number>(SHELL_GAME_CONFIG.baseSwapMs);
  const [summary, setSummary] = useState<SummaryData | null>(null);

  const timersRef = useRef<number[]>([]);
  const posRef = useRef<[number, number, number]>([0, 1, 2]);
  const claimedRef = useRef(false);
  posRef.current = positions;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);
  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);
  useEffect(() => { onReportHud('Streak', `${clearedRounds} ${clearedRounds === 1 ? 'Rd' : 'Rds'}`); }, [clearedRounds, onReportHud]);

  const startRound = useCallback((nextRound: number) => {
    clearTimers();
    const bone = Math.floor(Math.random() * 3);
    const { swaps, swapMs: speed } = getShellRoundParams(nextRound);
    const freshPos: [number, number, number] = [0, 1, 2];
    posRef.current = freshPos;
    setRound(nextRound); setBoneBowl(bone); setPositions(freshPos); setArcs([0, 0, 0]);
    setPickedWrong(null); setSwapMs(speed); setLifted([bone]); setPhase('reveal');

    later(() => {
      setLifted([]);
      setPhase('ready_shuffle');
      later(() => {
        setPhase('shuffle');
        let lastPair = '';
        const runSwap = (step: number) => {
          if (step >= swaps) {
            setArcs([0, 0, 0]); setPhase('pick'); return;
          }
          let a = 0; let b = 1;
          for (let tries = 0; tries < 10; tries += 1) {
            a = Math.floor(Math.random() * 3);
            b = (a + 1 + Math.floor(Math.random() * 2)) % 3;
            const key = `${Math.min(a, b)}-${Math.max(a, b)}`;
            if (key !== lastPair) { lastPair = key; break; }
          }
          const cur = [...posRef.current] as [number, number, number];
          const tmp = cur[a]; cur[a] = cur[b]; cur[b] = tmp;
          posRef.current = cur;
          const nextArc: [number, number, number] = [0, 0, 0];
          nextArc[a] = -18; nextArc[b] = 14;
          setArcs(nextArc); setPositions(cur);
          playSound('bowl_shuffle', soundMuted);
          later(() => setArcs([0, 0, 0]), Math.round(speed * 0.58));
          later(() => runSwap(step + 1), speed + 45);
        };
        runSwap(0);
      }, SHELL_GAME_CONFIG.preShufflePauseMs);
    }, SHELL_GAME_CONFIG.revealMs);
  }, [clearTimers, later, soundMuted]);

  useEffect(() => { startRound(1); }, [startRound]);

  const finishRun = useCallback((roundsWon: number, headline: string) => {
    if (claimedRef.current) return;
    claimedRef.current = true;
    clearTimers();
    const coins = calcShellGameCoins(roundsWon);
    const happy = roundsWon > 0 ? SHELL_GAME_CONFIG.happiness : Math.round(SHELL_GAME_CONFIG.happiness * 0.4);
    const msg = roundsWon > 0
      ? `cleared ${roundsWon} Shell Game round${roundsWon === 1 ? '' : 's'} (+\u20B1${coins})`
      : 'missed on Round 1 of Shell Game';
    const res = onFinishRound(roundsWon, coins, happy, msg);
    setSummary({
      coins: res.coinsEarned, xp: res.xpEarned, happy: res.happinessGained,
      headline, detail: roundsWon > 0 ? `Streak: ${roundsWon} Round${roundsWon === 1 ? '' : 's'} Cleared` : 'Better luck next shuffle!'
    });
    setPhase('summary');
  }, [clearTimers, onFinishRound]);

  const handlePick = (bowlId: number) => {
    if (phase !== 'pick') return;
    if (bowlId === boneBowl) {
      const nextCleared = clearedRounds + 1;
      setLifted([bowlId]); setClearedRounds(nextCleared); setPhase('round_win');
      playSound('catch', soundMuted);
    } else {
      setPickedWrong(bowlId); setLifted([bowlId, boneBowl]); setPhase('lost');
      playSound('hazard', soundMuted);
      later(() => finishRun(clearedRounds, clearedRounds > 0 ? 'Oops! Missed One!' : 'Oops! Wrong Bowl!'), 760);
    }
  };

  const resetAll = () => {
    claimedRef.current = false; setSummary(null); setClearedRounds(0); startRound(1);
  };

  const bankedCoins = calcShellGameCoins(clearedRounds);
  const statusText =
    phase === 'reveal' ? 'Remember where the golden bone hides!'
      : phase === 'shuffle' || phase === 'ready_shuffle' ? 'Keep your eyes on the bowls\u2026'
        : phase === 'pick' ? 'Tap a bowl to find Freya\u2019s bone!'
          : phase === 'round_win' ? 'Found it! Go next or cash out!'
            : 'There it was!';

  return (
    <div className="flex flex-col items-center px-3.5 pb-3.5 pt-2.5">
      <div className="mb-2 flex w-full max-w-[330px] items-center justify-between text-[11px] font-extrabold">
        <span className="rounded-full bg-[#FFF0CF] px-2.5 py-0.5 text-[#8A5B14]">Round {round}</span>
        <span className="rounded-full bg-[#E6F5E9] px-2.5 py-0.5 text-[#216B4C]">
          Banked: {'\u20B1'}{bankedCoins}
        </span>
      </div>

      {/* Cozy Mat & 3 Animated Bowls */}
      <div
        className="relative h-[176px] w-full max-w-[330px] overflow-hidden rounded-[24px] border-2 shadow-inner"
        style={{ background: 'linear-gradient(180deg, #FFF4E0 0%, #ECD1A8 100%)', borderColor: '#CFA36E' }}
      >
        <div className="absolute inset-x-4 bottom-4 h-12 rounded-full bg-[#B9854C]/25 blur-[2px]" />

        {[0, 1, 2].map((bowlId) => {
          const slot = positions[bowlId];
          const isLifted = lifted.includes(bowlId);
          const hasBone = bowlId === boneBowl;
          const isWrong = pickedWrong === bowlId;
          return (
            <div
              key={bowlId}
              className="absolute bottom-6 left-0 flex w-1/3 flex-col items-center justify-end"
              style={{
                transform: `translate3d(${slot * 100}%, 0, 0)`,
                transition: phase === 'shuffle' ? `transform ${swapMs}ms cubic-bezier(0.38, 0.04, 0.32, 1)` : 'transform 220ms ease-out',
                zIndex: arcs[bowlId] < 0 ? 30 : arcs[bowlId] > 0 ? 10 : 20
              }}
            >
              {/* Hidden Golden Bone underneath */}
              <span
                className={`pointer-events-none absolute bottom-1 flex items-center justify-center transition-opacity duration-150 ${
                  hasBone && isLifted ? 'opacity-100 arcade-mark-pop' : 'opacity-0'
                }`}
              >
                <GameIcon src={FOOD_ICON_PATHS.bone} size={40} />
              </span>

              <button
                type="button"
                disabled={phase !== 'pick'}
                onClick={() => handlePick(bowlId)}
                aria-label={`Bowl ${slot + 1}`}
                className={`relative flex h-[76px] w-[76px] items-center justify-center rounded-full border-2 shadow-md ${
                  phase === 'pick' ? 'cursor-pointer hover:brightness-105 active:scale-95' : 'cursor-default'
                }`}
                style={{
                  background: isWrong ? 'linear-gradient(180deg, #F5A396 0%, #D96552 100%)' : 'linear-gradient(180deg, #F5B864 0%, #D98629 100%)',
                  borderColor: isWrong ? '#A83F30' : '#9E5C15',
                  transform: `translateY(${isLifted ? -46 : arcs[bowlId]}px)`,
                  transition: phase === 'shuffle' ? `transform ${Math.round(swapMs * 0.5)}ms ease-in-out` : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)'
                }}
              >
                <GameIcon src={MINIGAME_ICON_PATHS.bowl} size={52} className="drop-shadow-sm" />
              </button>
            </div>
          );
        })}
      </div>

      <p className="mt-2.5 text-center text-[12px] font-bold text-[#7A5B43]">{statusText}</p>

      {phase === 'round_win' && (
        <div className="mt-2.5 grid w-full max-w-[330px] grid-cols-2 gap-2">
          <button
            type="button" onClick={() => startRound(round + 1)}
            className="rounded-xl py-2.5 text-[12px] font-extrabold text-white shadow-sm active:scale-[0.97]"
            style={{ background: 'linear-gradient(180deg, #5FD184 0%, #2F9E54 100%)' }}
          >
            Next Round (Rd {round + 1})
          </button>
          <button
            type="button" onClick={() => { playSound('gameOver', soundMuted); finishRun(clearedRounds, 'Cashed Out!'); }}
            className="rounded-xl border border-[#DFC4A6] bg-[#FFF0B8] py-2.5 text-[12px] font-extrabold text-[#7D4F0C] active:scale-[0.97]"
          >
            Cash Out ({'\u20B1'}{bankedCoins})
          </button>
        </div>
      )}

      {phase === 'summary' && summary && (
        <SoloWinCard
          headline={summary.headline} detail={summary.detail}
          coins={summary.coins} happy={summary.happy} xp={summary.xp}
          primaryLabel="Play Again" onPrimary={resetAll} onExit={onExit}
        />
      )}
    </div>
  );
}

