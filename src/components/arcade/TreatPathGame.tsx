import { useEffect, useMemo, useRef, useState } from 'react';
import { Flower2, Leaf, RotateCcw, Sprout, Star } from 'lucide-react';
import { calcTreatPathCoins, calcTreatPathStars, TREAT_PATH_CONFIG } from '../../config/arcadeConfig';
import { FOOD_ICON_PATHS, MINIGAME_ICON_PATHS } from '../../utils/iconRegistry';
import { playSound } from '../../utils/sound';
import {
  computeTreatPathFlow, scrambleTreatPath, type PipeKind, type TreatPathLevelDef
} from '../../utils/treatPathLogic';
import { GameIcon } from '../shared/GameIcon';
import { SoloWinCard } from './SoloWinCard';
import { TREAT_PATH_LEVELS } from './treatPathLevels';

interface TreatPathGameProps {
  soundMuted: boolean;
  onReportHud: (label: string, value: string) => void;
  onFinishRound: (scoreOrWins: number, coinsEarned: number, happinessGain: number, activityMessage: string) => { coinsEarned: number; xpEarned: number; happinessGained: number };
  onExit: () => void;
}

const DECO_ICONS = [Flower2, Leaf, Sprout, Flower2] as const;
const DECO_COLORS = ['#E59A38', '#4F9A58', '#3F8E4E', '#E37A9C'] as const;
function loadStars(): Record<number, number> {
  try { return JSON.parse(localStorage.getItem(TREAT_PATH_CONFIG.progressKey) ?? '{}') as Record<number, number>; } catch { return {}; }
}
function saveStars(map: Record<number, number>) {
  try { localStorage.setItem(TREAT_PATH_CONFIG.progressKey, JSON.stringify(map)); } catch { /* ignore */ }
}

function PipeSvg({ kind, lit, berry }: { kind: PipeKind; lit: boolean; berry: boolean }) {
  const stroke = lit ? '#2FB57D' : '#B5926E';
  const inner = lit ? '#FDE68A' : '#E5D1B8';
  const path =
    kind === 'I' ? 'M50 0 L50 100'
      : kind === 'L' ? 'M50 0 L50 50 L100 50'
        : kind === 'T' ? 'M50 0 L50 100 M50 50 L100 50'
          : 'M50 0 L50 100 M0 50 L100 50';
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <path d={path} fill="none" stroke={stroke} strokeWidth="36" strokeLinecap="round" strokeLinejoin="round" />
      <path d={path} fill="none" stroke={inner} strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
      {berry && <circle cx="50" cy="50" r="16" fill={lit ? '#FFE3EC' : '#FFF8EE'} stroke={lit ? '#E05D84' : '#C99B7A'} strokeWidth="4" />}
    </svg>
  );
}

/** 10-stage rotating garden pipe puzzle w/ live BFS flow highlight & optional +₱4 berry bonus. */
export function TreatPathGame({ soundMuted, onReportHud, onFinishRound, onExit }: TreatPathGameProps) {
  const [starsMap, setStarsMap] = useState<Record<number, number>>(loadStars);
  const [stageIdx, setStageIdx] = useState(() => {
    const saved = loadStars();
    const firstOpen = TREAT_PATH_LEVELS.findIndex((lv) => !saved[lv.stage]);
    return firstOpen >= 0 ? firstOpen : 0;
  });
  const level: TreatPathLevelDef = TREAT_PATH_LEVELS[stageIdx];
  const [board, setBoard] = useState(() => scrambleTreatPath(TREAT_PATH_LEVELS[stageIdx]));
  const [moves, setMoves] = useState(0);
  const [winInfo, setWinInfo] = useState<{ stars: 1 | 2 | 3; coins: number; xp: number; happy: number; gotBerry: boolean } | null>(null);
  const claimedRef = useRef(false);

  const flow = useMemo(() => computeTreatPathFlow(level, board.rotations), [level, board.rotations]);

  useEffect(() => {
    onReportHud('Stage', `${level.stage}/${TREAT_PATH_LEVELS.length}`);
  }, [level.stage, onReportHud]);

  const startStage = (idx: number) => {
    const target = TREAT_PATH_LEVELS[idx];
    claimedRef.current = false;
    setWinInfo(null);
    setMoves(0);
    setStageIdx(idx);
    setBoard(scrambleTreatPath(target));
    playSound('tap', soundMuted);
  };

  useEffect(() => {
    if (!flow.solved || claimedRef.current) return;
    claimedRef.current = true;
    const stars = calcTreatPathStars(moves, board.parMoves);
    const coins = calcTreatPathCoins(level.stage, stars, flow.gotBerry);
    const nextStars = { ...starsMap, [level.stage]: Math.max(starsMap[level.stage] ?? 0, stars) };
    setStarsMap(nextStars);
    saveStars(nextStars);
    const totalStars = Object.values(nextStars).reduce((a, b) => a + b, 0);
    const msg = `cleared Treat Path #${level.stage} (${stars} star${stars === 1 ? '' : 's'}${flow.gotBerry ? ' + Berry' : ''}, +\u20B1${coins})`;
    const tid = window.setTimeout(() => {
      const res = onFinishRound(totalStars, coins, TREAT_PATH_CONFIG.happiness, msg);
      playSound('levelup', soundMuted);
      setWinInfo({ stars, coins: res.coinsEarned, xp: res.xpEarned, happy: res.happinessGained, gotBerry: flow.gotBerry });
    }, 320);
    return () => window.clearTimeout(tid);
  }, [board.parMoves, flow.gotBerry, flow.solved, level.stage, moves, onFinishRound, soundMuted, starsMap]);

  const tapTile = (idx: number) => {
    if (flow.solved || winInfo) return;
    const tile = level.tiles[idx];
    if (tile.kind === '.' || tile.kind === 'X') return;
    playSound('pipe_turn', soundMuted);
    setMoves((m) => m + 1);
    setBoard((cur) => {
      const rotations = [...cur.rotations];
      const angles = [...cur.angles];
      rotations[idx] = (rotations[idx] + 1) % 4;
      angles[idx] += 90;
      return { ...cur, rotations, angles };
    });
  };

  const hasBerry = Boolean(level.berry);
  const berryIdx = level.berry ? level.berry[0] * level.size + level.berry[1] : -1;

  return (
    <div className="flex flex-col items-center px-3 pb-3.5 pt-2">
      {/* Stage Strip */}
      <div className="mb-2 flex w-full gap-1.5 overflow-x-auto pb-1">
        {TREAT_PATH_LEVELS.map((lv, i) => {
          const active = i === stageIdx;
          const st = starsMap[lv.stage] ?? 0;
          return (
            <button
              key={lv.stage} type="button" onClick={() => startStage(i)}
              className={`inline-flex shrink-0 items-center gap-0.5 rounded-xl border px-2 py-1 text-[10px] font-extrabold transition ${
                active ? 'border-[#57B385] bg-[#DCF5E8] text-[#1F6A47] shadow-sm' : 'border-[#E6CEB2] bg-[#FFF8EE] text-[#7B5B40]'
              }`}
            >
              <span>#{lv.stage}</span>
              {st > 0 && (
                <span className="ml-0.5 inline-flex items-center">
                  {Array.from({ length: st }, (_, k) => (
                    <Star key={k} className="h-2.5 w-2.5 fill-[#E5A93A] text-[#B87A14]" />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Stage Title & Live Stats */}
      <div className="mb-2 flex w-full max-w-[338px] items-center justify-between gap-2 text-[11px] font-extrabold">
        <span className="truncate text-[#4A3428]">{level.name} ({level.size}&times;{level.size})</span>
        <div className="flex shrink-0 items-center gap-1.5">
          {hasBerry && (
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] ${flow.gotBerry ? 'bg-[#FFE0EA] text-[#B32E5A]' : 'bg-[#F4E6D5] text-[#86624B]'}`}>
              <GameIcon src={FOOD_ICON_PATHS.strawberry} size={13} />
              <span>{flow.gotBerry ? `+\u20B1${TREAT_PATH_CONFIG.berryBonusCoins}!` : `+\u20B1${TREAT_PATH_CONFIG.berryBonusCoins}`}</span>
            </span>
          )}
          <span className="rounded-full bg-[#FFF0CF] px-2 py-0.5 text-[#8A5B14] tabular-nums">
            {moves} / {board.parMoves} par
          </span>
        </div>
      </div>

      {/* Garden Grid with Side Start/Goal Badges */}
      <div className="flex w-full max-w-[348px] items-center gap-1">
        {/* Left Edge Freya Start */}
        <div className="grid shrink-0 gap-1" style={{ gridTemplateRows: `repeat(${level.size}, 1fr)`, height: '274px' }}>
          {Array.from({ length: level.size }, (_, r) => (
            <div key={r} className="flex items-center justify-center">
              {r === level.startRow && (
                <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#39B57E] bg-[#DCF8EA] p-0.5 shadow-sm">
                  <GameIcon src={MINIGAME_ICON_PATHS.freyaFace} size={28} />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Pipe Grid */}
        <div
          className="grid flex-1 gap-1 rounded-[20px] border-2 p-1.5 shadow-inner"
          style={{
            gridTemplateColumns: `repeat(${level.size}, 1fr)`,
            backgroundColor: '#DFF0D6', borderColor: '#8EBE82', height: '274px'
          }}
        >
          {level.tiles.map((t, idx) => {
            const lit = flow.connected.has(idx);
            const isBerry = idx === berryIdx;
            if (t.kind === '.') {
              const di = (idx + level.stage) % DECO_ICONS.length;
              const DecoIcon = DECO_ICONS[di];
              return (
                <div key={idx} className="flex items-center justify-center rounded-xl bg-[#CDE5C1]/65 opacity-75">
                  <DecoIcon className="h-5 w-5" style={{ color: DECO_COLORS[di] }} strokeWidth={2.2} />
                </div>
              );
            }
            return (
              <button
                key={idx} type="button" onClick={() => tapTile(idx)}
                aria-label={`Rotate pipe tile ${idx + 1}${isBerry ? ' with bonus berry' : ''}`}
                className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl border transition active:scale-95"
                style={{
                  backgroundColor: lit ? '#E8FCF1' : '#FFF8EC',
                  borderColor: lit ? '#45B883' : '#DBC2A4',
                  boxShadow: lit ? 'inset 0 0 8px rgba(72, 199, 142, 0.35)' : undefined
                }}
              >
                <div
                  className="h-full w-full"
                  style={{
                    transform: `rotate(${board.angles[idx]}deg)`,
                    transition: 'transform 170ms cubic-bezier(0.22, 1, 0.36, 1)'
                  }}
                >
                  <PipeSvg kind={t.kind} lit={lit} berry={isBerry} />
                </div>
                {isBerry && (
                  <span className="pointer-events-none absolute flex items-center justify-center">
                    <GameIcon src={FOOD_ICON_PATHS.strawberry} size={20} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Right Edge Goal Bone */}
        <div className="grid shrink-0 gap-1" style={{ gridTemplateRows: `repeat(${level.size}, 1fr)`, height: '274px' }}>
          {Array.from({ length: level.size }, (_, r) => (
            <div key={r} className="flex items-center justify-center">
              {r === level.goalRow && (
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 p-0.5 shadow-sm transition ${
                    flow.solved ? 'arcade-win-cell border-[#E5A93A] bg-[#FFF0B8]' : 'border-[#D4B084] bg-[#FFF4E3]'
                  }`}
                >
                  <GameIcon src={FOOD_ICON_PATHS.bone} size={26} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {!winInfo ? (
        <div className="mt-2.5 flex w-full max-w-[338px] items-center justify-between gap-2">
          <p className="text-[11px] font-bold text-[#7A614A]">Tap tiles to rotate &amp; light the path!</p>
          <button
            type="button" onClick={() => startStage(stageIdx)}
            className="flex shrink-0 items-center gap-1 rounded-xl border border-[#DFC4A6] bg-[#FFF5E7] px-3 py-1.5 text-[11px] font-extrabold text-[#6D4C32] active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      ) : (
        <SoloWinCard
          stars={winInfo.stars}
          headline={`Yum! Path Connected${winInfo.gotBerry ? ' + Berry Bonus!' : '!'}`}
          coins={winInfo.coins} happy={winInfo.happy} xp={winInfo.xp}
          primaryLabel={stageIdx + 1 < TREAT_PATH_LEVELS.length ? 'Next Stage' : 'Play Stage 1'}
          onPrimary={() => startStage((stageIdx + 1) % TREAT_PATH_LEVELS.length)}
          onExit={onExit}
        />
      )}
    </div>
  );
}
