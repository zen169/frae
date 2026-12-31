import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import { calcUnblockFreyaCoins, calcUnblockFreyaStars, UNBLOCK_FREYA_CONFIG } from '../../config/arcadeConfig';
import { playSound } from '../../utils/sound';
import {
  getBlockSlideBounds, isFreyaUnblocked, moveYardBlock, type YardBlockDef, type YardBlockKind
} from '../../utils/unblockFreyaLogic';
import { SoloWinCard } from './SoloWinCard';
import { UNBLOCK_FREYA_LEVELS } from './unblockFreyaLevels';

interface UnblockFreyaGameProps {
  soundMuted: boolean;
  onReportHud: (label: string, value: string) => void;
  onFinishRound: (scoreOrWins: number, coinsEarned: number, happinessGain: number, activityMessage: string) => { coinsEarned: number; xpEarned: number; happinessGained: number };
  onExit: () => void;
}

const SIZE = UNBLOCK_FREYA_CONFIG.gridSize;
const STYLE: Record<YardBlockKind, { bg: string; border: string; emoji: string }> = {
  freya: { bg: 'linear-gradient(135deg, #FFE0B8 0%, #F29F7E 100%)', border: '#C95E45', emoji: '\uD83D\uDC36' },
  crate: { bg: 'linear-gradient(135deg, #E8C59B 0%, #C89763 100%)', border: '#8F6237', emoji: '\uD83D\uDCE6' },
  bench: { bg: 'linear-gradient(135deg, #D5B391 0%, #A97A50 100%)', border: '#754F2D', emoji: '\uD83E\uDEB5' },
  house: { bg: 'linear-gradient(135deg, #EFE5FF 0%, #CBB3F0 100%)', border: '#7D60B5', emoji: '\uD83C\uDFE0' },
  bush: { bg: 'linear-gradient(135deg, #CBEFB8 0%, #7CC47C 100%)', border: '#46874A', emoji: '\uD83C\uDF3F' }
};

function loadStars(): Record<number, number> {
  try { return JSON.parse(localStorage.getItem(UNBLOCK_FREYA_CONFIG.progressKey) ?? '{}') as Record<number, number>; } catch { return {}; }
}
function saveStars(map: Record<number, number>) {
  try { localStorage.setItem(UNBLOCK_FREYA_CONFIG.progressKey, JSON.stringify(map)); } catch { /* ignore */ }
}

interface DragState { id: string; orient: 'h' | 'v'; startClient: number; startCoord: number; min: number; max: number; deltaPx: number; }

/** 6×6 Rush Hour sliding yard puzzle w/ clamped touch/mouse drag, Undo, Reset & Exit Gate slide. */
export function UnblockFreyaGame({ soundMuted, onReportHud, onFinishRound, onExit }: UnblockFreyaGameProps) {
  const [starsMap, setStarsMap] = useState<Record<number, number>>(loadStars);
  const [stageIdx, setStageIdx] = useState(() => {
    const saved = loadStars();
    const nextOpen = UNBLOCK_FREYA_LEVELS.findIndex((lv) => !saved[lv.stage]);
    return nextOpen >= 0 ? nextOpen : 0;
  });
  const level = UNBLOCK_FREYA_LEVELS[stageIdx];
  const [blocks, setBlocks] = useState<YardBlockDef[]>(() => level.blocks.map((b) => ({ ...b })));
  const [undoStack, setUndoStack] = useState<YardBlockDef[][]>([]);
  const [moves, setMoves] = useState(0);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [exiting, setExiting] = useState(false);
  const [winInfo, setWinInfo] = useState<{ stars: 1 | 2 | 3; coins: number; xp: number; happy: number } | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const claimedRef = useRef(false);

  useEffect(() => { onReportHud('Stage', `${level.stage}/${UNBLOCK_FREYA_LEVELS.length}`); }, [level.stage, onReportHud]);

  const startStage = (idx: number) => {
    claimedRef.current = false;
    setDrag(null); setExiting(false); setWinInfo(null); setUndoStack([]); setMoves(0);
    setStageIdx(idx); setBlocks(UNBLOCK_FREYA_LEVELS[idx].blocks.map((b) => ({ ...b })));
    playSound('tap', soundMuted);
  };

  const getCellPx = () => (boardRef.current?.getBoundingClientRect().width ?? 288) / SIZE;

  const finishWin = (finalMoves: number) => {
    if (claimedRef.current) return;
    claimedRef.current = true;
    setExiting(true);
    playSound('bark', soundMuted);
    const stars = calcUnblockFreyaStars(finalMoves, level.parMoves);
    const coins = calcUnblockFreyaCoins(level.stage, stars);
    const nextStars = { ...starsMap, [level.stage]: Math.max(starsMap[level.stage] ?? 0, stars) };
    setStarsMap(nextStars); saveStars(nextStars);
    const totalStars = Object.values(nextStars).reduce((a, b) => a + b, 0);
    const msg = `unblocked Freya on #${level.stage} (${stars}\u2605, +\u20B1${coins})`;
    window.setTimeout(() => {
      const res = onFinishRound(totalStars, coins, UNBLOCK_FREYA_CONFIG.happiness, msg);
      playSound('levelup', soundMuted);
      setWinInfo({ stars, coins: res.coinsEarned, xp: res.xpEarned, happy: res.happinessGained });
    }, 430);
  };

  const handlePointerDown = (b: YardBlockDef, e: React.PointerEvent<HTMLDivElement>) => {
    if (exiting || winInfo) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const { min, max } = getBlockSlideBounds(blocks, b.id);
    setDrag({
      id: b.id, orient: b.orient, startClient: b.orient === 'h' ? e.clientX : e.clientY,
      startCoord: b.orient === 'h' ? b.x : b.y, min, max, deltaPx: 0
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const cellPx = getCellPx();
    const rawDelta = (drag.orient === 'h' ? e.clientX : e.clientY) - drag.startClient;
    const minPx = (drag.min - drag.startCoord) * cellPx;
    const maxPx = (drag.max - drag.startCoord) * cellPx;
    setDrag({ ...drag, deltaPx: Math.max(minPx, Math.min(maxPx, rawDelta)) });
  };

  const handlePointerEnd = () => {
    if (!drag) return;
    const cellPx = getCellPx();
    const targetCoord = Math.round(drag.startCoord + drag.deltaPx / cellPx);
    setDrag(null);
    const next = moveYardBlock(blocks, drag.id, targetCoord);
    if (!next) return;
    setUndoStack((s) => [...s.slice(-40), blocks]);
    setBlocks(next);
    const nextMoves = moves + 1;
    setMoves(nextMoves);
    playSound('tap', soundMuted);
    if (isFreyaUnblocked(next)) finishWin(nextMoves);
  };

  const handleUndo = () => {
    if (exiting || winInfo || undoStack.length === 0) return;
    setBlocks(undoStack[undoStack.length - 1]);
    setUndoStack((s) => s.slice(0, -1));
    setMoves((m) => Math.max(0, m - 1));
    playSound('tap', soundMuted);
  };

  return (
    <div className="flex flex-col items-center px-3 pb-3.5 pt-2">
      {/* Stage Selector */}
      <div className="mb-2 flex w-full gap-1.5 overflow-x-auto pb-1">
        {UNBLOCK_FREYA_LEVELS.map((lv, i) => {
          const active = i === stageIdx;
          const st = starsMap[lv.stage] ?? 0;
          return (
            <button
              key={lv.stage} type="button" onClick={() => startStage(i)}
              className={`shrink-0 rounded-xl border px-2 py-1 text-[10px] font-extrabold transition ${
                active ? 'border-[#967FE0] bg-[#EFE8FF] text-[#4C368A] shadow-sm' : 'border-[#E6CEB2] bg-[#FFF8EE] text-[#7B5B40]'
              }`}
            >
              #{lv.stage}{st > 0 ? ` ${'\u2605'.repeat(st)}` : ''}
            </button>
          );
        })}
      </div>

      <div className="mb-2 flex w-full max-w-[330px] items-center justify-between text-[11px] font-extrabold">
        <span className="truncate text-[#4A3428]">{level.name}</span>
        <span className="rounded-full bg-[#FFF0CF] px-2.5 py-0.5 text-[#8A5B14] tabular-nums">
          {moves} / {level.parMoves} par
        </span>
      </div>

      {/* 6×6 Yard Frame + Right Exit Gate */}
      <div className="relative flex w-full max-w-[324px] items-center pr-6">
        <div
          ref={boardRef}
          style={{ touchAction: 'none', backgroundColor: '#CFE6BA', borderColor: '#8FB578' }}
          className="relative aspect-square w-full overflow-hidden rounded-[20px] border-[3px] shadow-inner"
        >
          {/* Subtle lawn checkerboard */}
          <div className="pointer-events-none grid h-full w-full grid-cols-6 grid-rows-6">
            {Array.from({ length: 36 }, (_, i) => {
              const r = Math.floor(i / 6), c = i % 6;
              return (
                <div
                  key={i}
                  style={{ backgroundColor: r === UNBLOCK_FREYA_CONFIG.exitRow ? 'rgba(255,244,200,0.48)' : (r + c) % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'transparent' }}
                  className="border border-[#A4C88E]/30"
                />
              );
            })}
          </div>

          {/* Sliding Blocks */}
          {blocks.map((b) => {
            const st = STYLE[b.kind];
            const isDragged = drag?.id === b.id;
            const tx = isDragged && drag.orient === 'h' ? drag.deltaPx : 0;
            const ty = isDragged && drag.orient === 'v' ? drag.deltaPx : 0;
            const wPct = ((b.orient === 'h' ? b.len : 1) / SIZE) * 100;
            const hPct = ((b.orient === 'v' ? b.len : 1) / SIZE) * 100;
            return (
              <div
                key={b.id}
                onPointerDown={(e) => handlePointerDown(b, e)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                role="button"
                aria-label={`${b.kind} block`}
                className={`absolute p-[3px] ${isDragged ? 'z-20 cursor-grabbing' : 'z-10 cursor-grab'} ${b.kind === 'freya' && exiting ? 'freya-exit-slide z-30' : ''}`}
                style={{
                  left: `${(b.x / SIZE) * 100}%`, top: `${(b.y / SIZE) * 100}%`,
                  width: `${wPct}%`, height: `${hPct}%`,
                  transform: isDragged ? `translate3d(${tx}px, ${ty}px, 0)` : undefined,
                  transition: isDragged ? 'none' : 'left 130ms ease-out, top 130ms ease-out'
                }}
              >
                <div
                  className="flex h-full w-full items-center justify-center gap-1 rounded-xl border-2 shadow-md"
                  style={{ background: st.bg, borderColor: st.border }}
                >
                  <span className="text-xl leading-none">{st.emoji}</span>
                  {b.kind === 'freya' && <span className="text-[11px] font-extrabold text-[#5E281B]">{'\u2794'}</span>}
                </div>
              </div>
            );
          })}
        </div>

        {/* Exit Gate aligned with Row 2 */}
        <div
          className="pointer-events-none absolute right-0 flex w-7 flex-col items-center justify-center rounded-r-xl border-2 border-l-0 border-[#C98A3A] bg-[#FFE7A6] shadow-sm"
          style={{ top: `${(UNBLOCK_FREYA_CONFIG.exitRow / SIZE) * 100}%`, height: `${(1 / SIZE) * 100}%` }}
        >
          <span className="text-lg leading-none">{'\uD83D\uDEAA'}</span>
        </div>
      </div>

      {!winInfo ? (
        <div className="mt-2.5 grid w-full max-w-[324px] grid-cols-2 gap-2">
          <button
            type="button" disabled={undoStack.length === 0} onClick={handleUndo}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DFC4A6] bg-[#FFF5E7] py-2 text-[12px] font-extrabold text-[#6D4C32] disabled:opacity-45 active:scale-[0.97]"
          >
            <Undo2 className="h-3.5 w-3.5" /> Undo
          </button>
          <button
            type="button" onClick={() => startStage(stageIdx)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DFC4A6] bg-[#FFF5E7] py-2 text-[12px] font-extrabold text-[#6D4C32] active:scale-[0.97]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      ) : (
        <SoloWinCard
          stars={winInfo.stars} headline="Freya Escaped!"
          coins={winInfo.coins} happy={winInfo.happy} xp={winInfo.xp}
          primaryLabel={stageIdx + 1 < UNBLOCK_FREYA_LEVELS.length ? 'Next Stage' : 'Play Stage 1'}
          onPrimary={() => startStage((stageIdx + 1) % UNBLOCK_FREYA_LEVELS.length)}
          onExit={onExit}
        />
      )}
    </div>
  );
}
