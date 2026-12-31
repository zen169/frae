import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Star } from 'lucide-react';
import { calcPuppyMatchCoins, calcPuppyMatchStars, PUPPY_MATCH_CONFIG } from '../../config/arcadeConfig';
import { GAME_ICONS } from '../../utils/iconRegistry';
import { playSound } from '../../utils/sound';
import { GameIcon } from '../shared/GameIcon';
import { SoloWinCard } from './SoloWinCard';

interface PuppyMatchGameProps {
  soundMuted: boolean;
  onReportHud: (label: string, value: string) => void;
  onFinishRound: (scoreOrWins: number, coinsEarned: number, happinessGain: number, activityMessage: string) => { coinsEarned: number; xpEarned: number; happinessGained: number };
  onExit: () => void;
}

interface MatchCard { id: number; pairId: string; label: string; iconPath: string; matched: boolean; }

function createDeck(): MatchCard[] {
  const doubled = [...PUPPY_MATCH_CONFIG.icons, ...PUPPY_MATCH_CONFIG.icons];
  for (let i = doubled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = doubled[i]; doubled[i] = doubled[j]; doubled[j] = tmp;
  }
  return doubled.map((entry, id) => ({ id, pairId: entry.id, label: entry.label, iconPath: entry.iconPath, matched: false }));
}

/** 4×4 (8-pair) Puppy Match memory game with smooth CSS 3D flip & 600ms mismatch click-lock. */
export function PuppyMatchGame({ soundMuted, onReportHud, onFinishRound, onExit }: PuppyMatchGameProps) {
  const [deck, setDeck] = useState<MatchCard[]>(createDeck);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [winInfo, setWinInfo] = useState<{ stars: 1 | 2 | 3; coins: number; xp: number; happy: number } | null>(null);
  const timerRef = useRef<number | null>(null);
  const claimedRef = useRef(false);

  const pairsFound = deck.filter((c) => c.matched).length / 2;
  const liveStars = calcPuppyMatchStars(moves);

  useEffect(() => () => { if (timerRef.current !== null) window.clearTimeout(timerRef.current); }, []);
  useEffect(() => { onReportHud('Pairs', `${pairsFound}/${PUPPY_MATCH_CONFIG.pairCount}`); }, [pairsFound, onReportHud]);

  const resetGame = () => {
    if (timerRef.current !== null) { window.clearTimeout(timerRef.current); timerRef.current = null; }
    claimedRef.current = false;
    setDeck(createDeck()); setFlipped([]); setMoves(0); setLocked(false); setWinInfo(null);
    playSound('card_flip', soundMuted);
  };

  const handleFlip = (idx: number) => {
    if (locked || winInfo || deck[idx].matched || flipped.includes(idx)) return;
    playSound('card_flip', soundMuted);
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);
    if (nextFlipped.length < 2) return;

    const nextMoves = moves + 1;
    setMoves(nextMoves);
    const [a, b] = nextFlipped;
    if (deck[a].pairId === deck[b].pairId) {
      playSound('catch', soundMuted);
      const nextDeck = deck.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c));
      setDeck(nextDeck);
      setFlipped([]);

      if (nextDeck.every((c) => c.matched) && !claimedRef.current) {
        claimedRef.current = true;
        const stars = calcPuppyMatchStars(nextMoves);
        const coins = calcPuppyMatchCoins(stars);
        timerRef.current = window.setTimeout(() => {
          const msg = `matched all pairs in ${nextMoves} moves (${stars} star${stars === 1 ? '' : 's'}, +\u20B1${coins})`;
          const res = onFinishRound(stars, coins, PUPPY_MATCH_CONFIG.happiness, msg);
          playSound('levelup', soundMuted);
          setWinInfo({ stars, coins: res.coinsEarned, xp: res.xpEarned, happy: res.happinessGained });
        }, 380);
      }
    } else {
      setLocked(true);
      timerRef.current = window.setTimeout(() => {
        setFlipped([]); setLocked(false); timerRef.current = null;
      }, PUPPY_MATCH_CONFIG.mismatchDelayMs);
    }
  };

  return (
    <div className="flex flex-col items-center px-3.5 pb-3.5 pt-2.5">
      <div className="mb-2 flex w-full max-w-[324px] items-center justify-between text-[11px] font-extrabold">
        <span className="rounded-full bg-[#FFF0CF] px-2.5 py-0.5 text-[#8A5B14] tabular-nums">
          Moves: {moves}
        </span>
        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFE3EC] px-2.5 py-0.5 text-[#A43C5D]">
          {[1, 2, 3].map((n) => (
            <Star key={n} className={`h-3 w-3 ${n <= liveStars ? 'fill-[#F5B027] text-[#C9830C]' : 'text-[#DFB4C3]'}`} />
          ))}
        </span>
      </div>

      {/* 4×4 3D Flip Grid */}
      <div className="grid aspect-square w-full max-w-[324px] grid-cols-4 gap-2 rounded-[22px] border-2 border-[#E499B2] bg-[#FFE8F0] p-2.5 shadow-inner">
        {deck.map((card, idx) => {
          const isOpen = card.matched || flipped.includes(idx);
          return (
            <button
              key={card.id} type="button" onClick={() => handleFlip(idx)}
              disabled={locked || card.matched}
              aria-label={isOpen ? `Card ${card.label}` : 'Hidden memory card'}
              className="match-card-scene aspect-square cursor-pointer focus:outline-none disabled:cursor-default"
            >
              <div className={`match-card-inner ${isOpen ? 'is-flipped' : ''}`}>
                {/* Back */}
                <div
                  className="match-card-face flex items-center justify-center rounded-2xl border-2 border-[#D882A2] shadow-sm"
                  style={{ background: 'linear-gradient(135deg, #F6B3C9 0%, #DF7A99 100%)' }}
                >
                  <GameIcon src={GAME_ICONS.paw} size={28} className="opacity-85" />
                </div>
                {/* Front */}
                <div
                  className={`match-card-face match-card-front flex items-center justify-center rounded-2xl border-2 p-1 shadow-sm ${
                    card.matched ? 'border-[#57B385] bg-[#E8FCF1]' : 'border-[#E6C39A] bg-[#FFFBF4]'
                  }`}
                >
                  <GameIcon src={card.iconPath} size={42} />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {!winInfo ? (
        <div className="mt-2.5 flex w-full max-w-[324px] items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7A5B43]">
            <span>Find all 8 pairs for 3</span>
            <Star className="h-3 w-3 fill-[#F5B027] text-[#C9830C]" />
          </p>
          <button
            type="button" onClick={resetGame}
            className="flex shrink-0 items-center gap-1 rounded-xl border border-[#DFC4A6] bg-[#FFF5E7] px-3 py-1.5 text-[11px] font-extrabold text-[#6D4C32] active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Shuffle
          </button>
        </div>
      ) : (
        <SoloWinCard
          stars={winInfo.stars} headline="All Pairs Matched!" detail={`Completed in ${moves} moves`}
          coins={winInfo.coins} happy={winInfo.happy} xp={winInfo.xp}
          primaryLabel="Play Again" onPrimary={resetGame} onExit={onExit}
        />
      )}
    </div>
  );
}

