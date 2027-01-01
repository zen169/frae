import type { ArcadeCategory, ArcadeGameId, MultiplayerGameId, SoloGameId } from '../types/game';
import { FOOD_ICON_PATHS, GAME_ICONS, MINIGAME_ICON_PATHS } from '../utils/iconRegistry';

/** Editable reward & balance definition for every game in the Frae Arcade (Food ₱15–₱120, Clothes ₱65+). */
export interface ArcadeRewardConfig {
  coins: number; coinsMin?: number; coinsMax?: number;
  happiness: number; nonWinHappinessRatio?: number; botHappinessRatio?: number;
}
export interface ArcadeGameDef {
  id: ArcadeGameId; category: ArcadeCategory; title: string; iconPath: string; tagline: string;
  accentBg: string; accentBorder: string; status: 'ready' | 'soon'; rewards: ArcadeRewardConfig;
}
export interface MergeTileMeta { label: string; iconPath: string; bg: string; border: string; text: string; }
export interface SqueakyItemDef { id: string; iconPath: string; label: string; points: number; weight: number; showMs: number; hazard?: boolean; }

/** Shared tokens & invite timing for live 2-player arcade matches (always 0 ₱). */
export const MULTIPLAYER_CONFIG = {
  hostTokenPath: MINIGAME_ICON_PATHS.tokenBone,
  guestTokenPath: MINIGAME_ICON_PATHS.tokenHeart,
  hostBg: '#FFF0CE', hostBorder: '#E5A94C',
  guestBg: '#FFE3EC', guestBorder: '#E685A5',
  botName: 'Freya Bot', botIconPath: MINIGAME_ICON_PATHS.freyaFace,
  inviteTimeoutMs: 60_000, waitingBotHintMs: 10_000, botMinThinkMs: 480, notificationIcon: '/icon-192.png'
} as const;
export const VANISHING_TTT_CONFIG = { size: 3, maxMarksPerPlayer: 3, botThinkMs: 540 } as const;
export const CONNECT_4_CONFIG = { rows: 6, cols: 7, connectLength: 4, botThinkMs: 580, dropAnimMs: 360 } as const;

/** Treat Merge (4×4 Puppy 2048) balance, tiers & payout formula. */
export const TREAT_MERGE_CONFIG = {
  size: 4, minScoreForCoins: 60, minCoins: 12, maxCoins: 45, scoreDivisor: 95,
  spawnTwoChance: 0.9, minSwipePx: 22, happiness: 14,
  tileTierBonus: { 64: 2, 128: 4, 256: 7, 512: 10, 1024: 14 } as Record<number, number>,
  tiles: {
    2: { label: 'Carrot', iconPath: FOOD_ICON_PATHS.carrot, bg: '#FFF1E3', border: '#EBB17A', text: '#874615' },
    4: { label: 'Blueberry', iconPath: FOOD_ICON_PATHS.blueberry, bg: '#EAEFFF', border: '#99A8E3', text: '#2D3C82' },
    8: { label: 'Banana', iconPath: FOOD_ICON_PATHS.banana, bg: '#FFF8D6', border: '#E8C966', text: '#75540E' },
    16: { label: 'Bone', iconPath: FOOD_ICON_PATHS.bone, bg: '#FFEFD1', border: '#E6B97D', text: '#6B4626' },
    32: { label: 'Donut', iconPath: FOOD_ICON_PATHS.doggy_donut, bg: '#FFE6F0', border: '#E896B8', text: '#8A2F58' },
    64: { label: 'Salmon', iconPath: FOOD_ICON_PATHS.salmon, bg: '#FFE4D0', border: '#EB9D68', text: '#8A441A' },
    128: { label: 'Steak', iconPath: FOOD_ICON_PATHS.steak, bg: '#F7E3DF', border: '#C98273', text: '#6E2B1E' },
    256: { label: 'Collar', iconPath: GAME_ICONS.wardrobeCollar, bg: '#FFD8E6', border: '#E0799F', text: '#852449' },
    512: { label: 'Crown', iconPath: GAME_ICONS.crown, bg: '#FFF0B3', border: '#E5AE30', text: '#7A5208' },
    1024: { label: 'Trophy', iconPath: GAME_ICONS.trophy, bg: '#FFE38A', border: '#D49117', text: '#613D00' }
  } as Record<number, MergeTileMeta>
} as const;

/** Treat Path (rotating pipe puzzle) payout formula & star thresholds. */
export const TREAT_PATH_CONFIG = {
  minCoins: 18, maxCoins: 35, stageBaseStep: 1.0, starBonus: { 1: 0, 2: 2, 3: 4 } as Record<1 | 2 | 3, number>,
  berryBonusCoins: 4, threeStarSlack: 2, twoStarRatio: 1.55, twoStarSlack: 2, happiness: 12, progressKey: 'frae_treat_path_stars'
} as const;

/** Unblock Freya (6×6 Rush Hour puzzle) payout formula & star thresholds. */
export const UNBLOCK_FREYA_CONFIG = {
  gridSize: 6, exitRow: 2, exitCol: 4, minCoins: 18, maxCoins: 38, stageBaseStep: 1.4,
  starBonus: { 1: 0, 2: 3, 3: 6 } as Record<1 | 2 | 3, number>,
  threeStarSlack: 2, twoStarRatio: 1.6, twoStarSlack: 3, happiness: 12, progressKey: 'frae_unblock_freya_stars'
} as const;

/** Shell Game (3-bowl streak shuffle) speeds, reveal timings & payout formula (`₱0` if missed on Rd 1). */
export const SHELL_GAME_CONFIG = {
  minCoins: 10, maxCoins: 35, coinsPerExtraRound: 5,
  baseSwaps: 3, swapsPerRound: 1, maxSwaps: 9,
  baseSwapMs: 470, speedStepMs: 40, minSwapMs: 245,
  revealMs: 1100, preShufflePauseMs: 260, happiness: 10
} as const;

/** Squeaky Pop (30s garden bush whack-a-mole) spawn rates, item weights & payout formula. */
export const SQUEAKY_POP_CONFIG = {
  durationSec: 30, bushCount: 6, maxSimultaneous: 3,
  minCoins: 10, maxCoins: 35, scoreDivisor: 14, happiness: 12,
  baseSpawnMs: 740, minSpawnMs: 420, spawnRampPerSec: 10.5,
  comboThresholds: { x2: 3, x3: 6 },
  items: [
    { id: 'duck', iconPath: MINIGAME_ICON_PATHS.duck, label: 'Duck', points: 10, weight: 42, showMs: 1280 },
    { id: 'bone', iconPath: FOOD_ICON_PATHS.bone, label: 'Bone', points: 15, weight: 28, showMs: 1080 },
    { id: 'crown', iconPath: GAME_ICONS.crown, label: 'Crown', points: 30, weight: 10, showMs: 820 },
    { id: 'bee', iconPath: MINIGAME_ICON_PATHS.bee, label: 'Bee', points: -15, weight: 10, showMs: 1200, hazard: true },
    { id: 'chili', iconPath: MINIGAME_ICON_PATHS.chili, label: 'Chili', points: -15, weight: 10, showMs: 1200, hazard: true }
  ] as readonly SqueakyItemDef[]
} as const;

/** Puppy Match (4×4 3D flip memory) custom icon pairs, lock timing & star payout formula. */
export const PUPPY_MATCH_CONFIG = {
  icons: [
    { id: 'freya', label: 'Freya', iconPath: MINIGAME_ICON_PATHS.freyaFace },
    { id: 'bone', label: 'Bone', iconPath: FOOD_ICON_PATHS.bone },
    { id: 'teddy', label: 'Teddy', iconPath: MINIGAME_ICON_PATHS.teddy },
    { id: 'crown', label: 'Crown', iconPath: GAME_ICONS.crown },
    { id: 'doggy_donut', label: 'Donut', iconPath: FOOD_ICON_PATHS.doggy_donut },
    { id: 'strawberry', label: 'Strawberry', iconPath: FOOD_ICON_PATHS.strawberry },
    { id: 'ball', label: 'Ball', iconPath: MINIGAME_ICON_PATHS.ball },
    { id: 'bathtub', label: 'Bathtub', iconPath: MINIGAME_ICON_PATHS.bathtubMini }
  ] as const,
  pairCount: 8, mismatchDelayMs: 600,
  threeStarMaxMoves: 12, twoStarMaxMoves: 17,
  starCoins: { 1: 15, 2: 25, 3: 35 } as Record<1 | 2 | 3, number>,
  minCoins: 15, maxCoins: 35, happiness: 12
} as const;

const clampInt = (val: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(val)));

export const getMergeTileMeta = (value: number): MergeTileMeta => TREAT_MERGE_CONFIG.tiles[value >= 1024 ? 1024 : value] ?? TREAT_MERGE_CONFIG.tiles[2];
export function calcTreatMergeCoins(score: number, maxTile: number): number {
  const c = TREAT_MERGE_CONFIG;
  if (score < c.minScoreForCoins) return 0;
  let bonus = 0;
  for (const [tierStr, pts] of Object.entries(c.tileTierBonus)) if (maxTile >= Number(tierStr)) bonus = Math.max(bonus, pts);
  return clampInt(c.minCoins + (score - c.minScoreForCoins) / c.scoreDivisor + bonus, c.minCoins, c.maxCoins);
}

export const calcTreatPathStars = (moves: number, parMoves: number): 1 | 2 | 3 =>
  moves <= parMoves + TREAT_PATH_CONFIG.threeStarSlack ? 3 : moves <= Math.ceil(parMoves * TREAT_PATH_CONFIG.twoStarRatio) + TREAT_PATH_CONFIG.twoStarSlack ? 2 : 1;
export const calcTreatPathCoins = (stageNumber: number, stars: 1 | 2 | 3, gotBerry: boolean): number =>
  clampInt(TREAT_PATH_CONFIG.minCoins + Math.max(0, stageNumber - 1) * TREAT_PATH_CONFIG.stageBaseStep + (TREAT_PATH_CONFIG.starBonus[stars] ?? 0) + (gotBerry ? TREAT_PATH_CONFIG.berryBonusCoins : 0), TREAT_PATH_CONFIG.minCoins, TREAT_PATH_CONFIG.maxCoins);

export const calcUnblockFreyaStars = (moves: number, parMoves: number): 1 | 2 | 3 =>
  moves <= parMoves + UNBLOCK_FREYA_CONFIG.threeStarSlack ? 3 : moves <= Math.ceil(parMoves * UNBLOCK_FREYA_CONFIG.twoStarRatio) + UNBLOCK_FREYA_CONFIG.twoStarSlack ? 2 : 1;
export const calcUnblockFreyaCoins = (stageNumber: number, stars: 1 | 2 | 3): number =>
  clampInt(UNBLOCK_FREYA_CONFIG.minCoins + Math.max(0, stageNumber - 1) * UNBLOCK_FREYA_CONFIG.stageBaseStep + (UNBLOCK_FREYA_CONFIG.starBonus[stars] ?? 0), UNBLOCK_FREYA_CONFIG.minCoins, UNBLOCK_FREYA_CONFIG.maxCoins);

export const getShellRoundParams = (round: number) => ({
  swaps: Math.min(SHELL_GAME_CONFIG.maxSwaps, SHELL_GAME_CONFIG.baseSwaps + Math.max(0, round - 1) * SHELL_GAME_CONFIG.swapsPerRound),
  swapMs: Math.max(SHELL_GAME_CONFIG.minSwapMs, SHELL_GAME_CONFIG.baseSwapMs - Math.max(0, round - 1) * SHELL_GAME_CONFIG.speedStepMs)
});
export const calcShellGameCoins = (clearedRounds: number): number =>
  clearedRounds <= 0 ? 0 : clampInt(SHELL_GAME_CONFIG.minCoins + (clearedRounds - 1) * SHELL_GAME_CONFIG.coinsPerExtraRound, SHELL_GAME_CONFIG.minCoins, SHELL_GAME_CONFIG.maxCoins);

export const getSqueakyComboMult = (streak: number): 1 | 2 | 3 =>
  streak >= SQUEAKY_POP_CONFIG.comboThresholds.x3 ? 3 : streak >= SQUEAKY_POP_CONFIG.comboThresholds.x2 ? 2 : 1;
export const calcSqueakyPopCoins = (score: number): number =>
  score <= 0 ? 0 : clampInt(SQUEAKY_POP_CONFIG.minCoins + score / SQUEAKY_POP_CONFIG.scoreDivisor, SQUEAKY_POP_CONFIG.minCoins, SQUEAKY_POP_CONFIG.maxCoins);

export const calcPuppyMatchStars = (moves: number): 1 | 2 | 3 =>
  moves <= PUPPY_MATCH_CONFIG.threeStarMaxMoves ? 3 : moves <= PUPPY_MATCH_CONFIG.twoStarMaxMoves ? 2 : 1;
export const calcPuppyMatchCoins = (stars: 1 | 2 | 3): number =>
  clampInt(PUPPY_MATCH_CONFIG.starCoins[stars] ?? PUPPY_MATCH_CONFIG.minCoins, PUPPY_MATCH_CONFIG.minCoins, PUPPY_MATCH_CONFIG.maxCoins);

export const ARCADE_GAMES: readonly ArcadeGameDef[] = [
  { id: 'vanishing_ttt', category: 'multiplayer', title: 'Vanishing Tic-Tac-Toe', iconPath: MINIGAME_ICON_PATHS.vanishingTtt, tagline: '3 marks max — oldest fades!', accentBg: 'linear-gradient(135deg, #FFF5DB 0%, #FFE4B8 100%)', accentBorder: '#E6B268', status: 'ready', rewards: { coins: 0, happiness: 12, nonWinHappinessRatio: 1, botHappinessRatio: 1 } },
  { id: 'connect_4', category: 'multiplayer', title: 'Paws Connect 4', iconPath: MINIGAME_ICON_PATHS.connect4, tagline: 'Drop 4 paws in a row!', accentBg: 'linear-gradient(135deg, #FFE8F0 0%, #FFD4E2 100%)', accentBorder: '#E499B2', status: 'ready', rewards: { coins: 0, happiness: 14, nonWinHappinessRatio: 1, botHappinessRatio: 1 } },
  { id: 'treat_merge', category: 'solo', title: 'Treat Merge', iconPath: MINIGAME_ICON_PATHS.treatMerge, tagline: 'Merge matching treats higher!', accentBg: 'linear-gradient(135deg, #FFF3E0 0%, #FFE0B5 100%)', accentBorder: '#E8B676', status: 'ready', rewards: { coins: 12, coinsMin: 12, coinsMax: 45, happiness: 14 } },
  { id: 'treat_path', category: 'solo', title: 'Treat Path', iconPath: MINIGAME_ICON_PATHS.treatPath, tagline: 'Rotate pipes to reach the bone!', accentBg: 'linear-gradient(135deg, #E6F7EE 0%, #CBEFDB 100%)', accentBorder: '#79C49B', status: 'ready', rewards: { coins: 18, coinsMin: 18, coinsMax: 35, happiness: 12 } },
  { id: 'unblock_freya', category: 'solo', title: 'Unblock Freya', iconPath: MINIGAME_ICON_PATHS.unblockFreya, tagline: 'Slide toys to clear Freya\u2019s way!', accentBg: 'linear-gradient(135deg, #EFEAFF 0%, #DFD4FF 100%)', accentBorder: '#A996E6', status: 'ready', rewards: { coins: 18, coinsMin: 18, coinsMax: 38, happiness: 12 } },
  { id: 'shell_game', category: 'solo', title: 'Shell Game', iconPath: MINIGAME_ICON_PATHS.shellGame, tagline: 'Track the hidden golden bone!', accentBg: 'linear-gradient(135deg, #FFF8DC 0%, #FCE9A4 100%)', accentBorder: '#DFB64E', status: 'ready', rewards: { coins: 10, coinsMin: 10, coinsMax: 35, happiness: 10 } },
  { id: 'squeaky_pop', category: 'solo', title: 'Squeaky Pop', iconPath: MINIGAME_ICON_PATHS.squeakyPop, tagline: 'Pop squeaky toys in 30 seconds!', accentBg: 'linear-gradient(135deg, #E5F3FF 0%, #CBE5FF 100%)', accentBorder: '#7CB6E8', status: 'ready', rewards: { coins: 10, coinsMin: 10, coinsMax: 35, happiness: 12 } },
  { id: 'puppy_match', category: 'solo', title: 'Puppy Match', iconPath: MINIGAME_ICON_PATHS.puppyMatch, tagline: 'Flip & match cozy puppy pairs!', accentBg: 'linear-gradient(135deg, #FFEBF1 0%, #FFD6E3 100%)', accentBorder: '#E596B2', status: 'ready', rewards: { coins: 15, coinsMin: 15, coinsMax: 35, happiness: 12 } }
] as const;

const GAME_MAP = new Map<ArcadeGameId, ArcadeGameDef>(ARCADE_GAMES.map((g) => [g.id, g]));
export const getArcadeGame = (id: ArcadeGameId): ArcadeGameDef => GAME_MAP.get(id) ?? ARCADE_GAMES[0];
export const getArcadeGamesByCategory = (category: ArcadeCategory): ArcadeGameDef[] => ARCADE_GAMES.filter((g) => g.category === category);
export const isMultiplayerGameId = (id: string): id is MultiplayerGameId => id === 'vanishing_ttt' || id === 'connect_4';
export const isPlayableSoloGameId = (id: string): id is SoloGameId =>
  id === 'treat_merge' || id === 'treat_path' || id === 'unblock_freya' || id === 'shell_game' || id === 'squeaky_pop' || id === 'puppy_match';

export const isStarScoredGame = (game: ArcadeGameDef): boolean =>
  game.id === 'treat_path' || game.id === 'unblock_freya' || game.id === 'puppy_match';

export function formatArcadeBest(game: ArcadeGameDef, best: number): string {
  if (game.category === 'multiplayer') return `${best} ${best === 1 ? 'Win' : 'Wins'}`;
  if (game.id === 'treat_path' || game.id === 'unblock_freya') return `${best}/30`;
  if (game.id === 'puppy_match') return `${best}/3`;
  if (game.id === 'shell_game') return `Rd ${best}`;
  return `${best.toLocaleString()}`;
}
