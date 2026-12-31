import type { ArcadeCategory, ArcadeGameId, MultiplayerGameId, SoloGameId } from '../types/game';

/** Editable reward & balance definition for every game in the Frae Arcade (Food ₱15–₱120, Clothes ₱65+). */
export interface ArcadeRewardConfig {
  coins: number; coinsMin?: number; coinsMax?: number;
  happiness: number; nonWinHappinessRatio?: number; botHappinessRatio?: number;
}

export interface ArcadeGameDef {
  id: ArcadeGameId; category: ArcadeCategory; title: string; icon: string; tagline: string;
  accentBg: string; accentBorder: string; status: 'ready' | 'soon'; rewards: ArcadeRewardConfig;
}

/** Shared tokens & invite timing for live 2-player arcade matches (always 0 ₱). */
export const MULTIPLAYER_CONFIG = {
  hostToken: '\uD83E\uDDB4', guestToken: '\uD83E\uDE77', hostBg: '#FFF0CE', hostBorder: '#E5A94C',
  guestBg: '#FFE3EC', guestBorder: '#E685A5', botName: 'Freya Bot', botEmoji: '\uD83D\uDC36',
  inviteTimeoutMs: 60_000, waitingBotHintMs: 10_000, botMinThinkMs: 480, notificationIcon: '/icon-192.png'
} as const;

export const VANISHING_TTT_CONFIG = { size: 3, maxMarksPerPlayer: 3, botThinkMs: 540 } as const;
export const CONNECT_4_CONFIG = { rows: 6, cols: 7, connectLength: 4, botThinkMs: 580, dropAnimMs: 360 } as const;

export interface MergeTileMeta { label: string; emoji: string; bg: string; border: string; text: string; }

/** Editable Treat Merge (4×4 Puppy 2048) balance, progression tiers & coin payout formula. */
export const TREAT_MERGE_CONFIG = {
  size: 4,
  minScoreForCoins: 60,
  minCoins: 12,
  maxCoins: 45,
  scoreDivisor: 95,
  spawnTwoChance: 0.9,
  minSwipePx: 22,
  happiness: 14,
  tileTierBonus: { 64: 2, 128: 4, 256: 7, 512: 10, 1024: 14 } as Record<number, number>,
  tiles: {
    2: { label: 'Kibble', emoji: '\uD83E\uDD63', bg: '#FFF7E8', border: '#E8CFB0', text: '#6D4C32' },
    4: { label: 'Bone', emoji: '\uD83E\uDDB4', bg: '#FFEFD1', border: '#E6B97D', text: '#6B4626' },
    8: { label: 'Apple', emoji: '\uD83C\uDF4E', bg: '#FFE2DC', border: '#E79A8B', text: '#8C3629' },
    16: { label: 'Milk', emoji: '\uD83E\uDD5B', bg: '#E6F5FF', border: '#8EC4E6', text: '#265E82' },
    32: { label: 'Pup-Cup', emoji: '\uD83E\uDDC1', bg: '#FFE8F2', border: '#E89DC0', text: '#8A335C' },
    64: { label: 'Salmon', emoji: '\uD83D\uDC1F', bg: '#FFE4D0', border: '#EB9D68', text: '#8A441A' },
    128: { label: 'Pup-Cake', emoji: '\uD83C\uDF82', bg: '#EFE7FF', border: '#AE97E8', text: '#4C368A' },
    256: { label: 'Collar', emoji: '\uD83E\uDE77', bg: '#FFD8E6', border: '#E0799F', text: '#852449' },
    512: { label: 'Crown', emoji: '\uD83D\uDC51', bg: '#FFF0B3', border: '#E5AE30', text: '#7A5208' },
    1024: { label: 'Trophy', emoji: '\uD83C\uDFC6', bg: '#FFE38A', border: '#D49117', text: '#613D00' }
  } as Record<number, MergeTileMeta>
} as const;

/** Editable Treat Path (rotating pipe puzzle) payout formula, caps & star thresholds. */
export const TREAT_PATH_CONFIG = {
  minCoins: 18, maxCoins: 35, stageBaseStep: 1.0,
  starBonus: { 1: 0, 2: 2, 3: 4 } as Record<1 | 2 | 3, number>,
  berryBonusCoins: 4, threeStarSlack: 2, twoStarRatio: 1.55, twoStarSlack: 2,
  happiness: 12, progressKey: 'frae_treat_path_stars'
} as const;

/** Editable Unblock Freya (6×6 Rush Hour puzzle) payout formula, caps & star thresholds. */
export const UNBLOCK_FREYA_CONFIG = {
  gridSize: 6, exitRow: 2, exitCol: 4, minCoins: 18, maxCoins: 38, stageBaseStep: 1.4,
  starBonus: { 1: 0, 2: 3, 3: 6 } as Record<1 | 2 | 3, number>,
  threeStarSlack: 2, twoStarRatio: 1.6, twoStarSlack: 3,
  happiness: 12, progressKey: 'frae_unblock_freya_stars'
} as const;

const clampInt = (val: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(val)));

export function getMergeTileMeta(value: number): MergeTileMeta {
  return TREAT_MERGE_CONFIG.tiles[value >= 1024 ? 1024 : value] ?? TREAT_MERGE_CONFIG.tiles[2];
}

export function calcTreatMergeCoins(score: number, maxTile: number): number {
  const c = TREAT_MERGE_CONFIG;
  if (score < c.minScoreForCoins) return 0;
  let bonus = 0;
  for (const [tierStr, pts] of Object.entries(c.tileTierBonus)) {
    if (maxTile >= Number(tierStr)) bonus = Math.max(bonus, pts);
  }
  return clampInt(c.minCoins + (score - c.minScoreForCoins) / c.scoreDivisor + bonus, c.minCoins, c.maxCoins);
}

export function calcTreatPathStars(moves: number, parMoves: number): 1 | 2 | 3 {
  const c = TREAT_PATH_CONFIG;
  if (moves <= parMoves + c.threeStarSlack) return 3;
  if (moves <= Math.ceil(parMoves * c.twoStarRatio) + c.twoStarSlack) return 2;
  return 1;
}

export function calcTreatPathCoins(stageNumber: number, stars: 1 | 2 | 3, gotBerry: boolean): number {
  const c = TREAT_PATH_CONFIG;
  const raw = c.minCoins + Math.max(0, stageNumber - 1) * c.stageBaseStep + (c.starBonus[stars] ?? 0) + (gotBerry ? c.berryBonusCoins : 0);
  return clampInt(raw, c.minCoins, c.maxCoins);
}

export function calcUnblockFreyaStars(moves: number, parMoves: number): 1 | 2 | 3 {
  const c = UNBLOCK_FREYA_CONFIG;
  if (moves <= parMoves + c.threeStarSlack) return 3;
  if (moves <= Math.ceil(parMoves * c.twoStarRatio) + c.twoStarSlack) return 2;
  return 1;
}

export function calcUnblockFreyaCoins(stageNumber: number, stars: 1 | 2 | 3): number {
  const c = UNBLOCK_FREYA_CONFIG;
  const raw = c.minCoins + Math.max(0, stageNumber - 1) * c.stageBaseStep + (c.starBonus[stars] ?? 0);
  return clampInt(raw, c.minCoins, c.maxCoins);
}

export const ARCADE_GAMES: readonly ArcadeGameDef[] = [
  { id: 'vanishing_ttt', category: 'multiplayer', title: 'Vanishing Tic-Tac-Toe', icon: '\u2B55', tagline: '3 marks max — oldest fades!', accentBg: 'linear-gradient(135deg, #FFF5DB 0%, #FFE4B8 100%)', accentBorder: '#E6B268', status: 'ready', rewards: { coins: 0, happiness: 12, nonWinHappinessRatio: 1, botHappinessRatio: 1 } },
  { id: 'connect_4', category: 'multiplayer', title: 'Paws Connect 4', icon: '\uD83D\uDC3E', tagline: 'Drop 4 paws in a row!', accentBg: 'linear-gradient(135deg, #FFE8F0 0%, #FFD4E2 100%)', accentBorder: '#E499B2', status: 'ready', rewards: { coins: 0, happiness: 14, nonWinHappinessRatio: 1, botHappinessRatio: 1 } },
  { id: 'treat_merge', category: 'solo', title: 'Treat Merge', icon: '\uD83C\uDF6A', tagline: 'Merge matching treats higher!', accentBg: 'linear-gradient(135deg, #FFF3E0 0%, #FFE0B5 100%)', accentBorder: '#E8B676', status: 'ready', rewards: { coins: 12, coinsMin: 12, coinsMax: 45, happiness: 14 } },
  { id: 'treat_path', category: 'solo', title: 'Treat Path', icon: '\uD83D\uDDFA\uFE0F', tagline: 'Rotate pipes to reach the bone!', accentBg: 'linear-gradient(135deg, #E6F7EE 0%, #CBEFDB 100%)', accentBorder: '#79C49B', status: 'ready', rewards: { coins: 18, coinsMin: 18, coinsMax: 35, happiness: 12 } },
  { id: 'unblock_freya', category: 'solo', title: 'Unblock Freya', icon: '\uD83E\uDDF1', tagline: 'Slide toys to clear Freya\u2019s way!', accentBg: 'linear-gradient(135deg, #EFEAFF 0%, #DFD4FF 100%)', accentBorder: '#A996E6', status: 'ready', rewards: { coins: 18, coinsMin: 18, coinsMax: 38, happiness: 12 } },
  { id: 'shell_game', category: 'solo', title: 'Shell Game', icon: '\uD83E\uDD64', tagline: 'Track the hidden golden bone!', accentBg: 'linear-gradient(135deg, #FFF8DC 0%, #FCE9A4 100%)', accentBorder: '#DFB64E', status: 'soon', rewards: { coins: 10, coinsMin: 10, coinsMax: 35, happiness: 10 } },
  { id: 'squeaky_pop', category: 'solo', title: 'Squeaky Pop', icon: '\uD83C\uDF88', tagline: 'Pop squeaky toys in rhythm!', accentBg: 'linear-gradient(135deg, #E5F3FF 0%, #CBE5FF 100%)', accentBorder: '#7CB6E8', status: 'soon', rewards: { coins: 10, coinsMin: 10, coinsMax: 35, happiness: 12 } },
  { id: 'puppy_match', category: 'solo', title: 'Puppy Match', icon: '\uD83C\uDCCF', tagline: 'Flip & match cozy puppy pairs!', accentBg: 'linear-gradient(135deg, #FFEBF1 0%, #FFD6E3 100%)', accentBorder: '#E596B2', status: 'soon', rewards: { coins: 15, coinsMin: 15, coinsMax: 35, happiness: 12 } }
] as const;

const GAME_MAP = new Map<ArcadeGameId, ArcadeGameDef>(ARCADE_GAMES.map((g) => [g.id, g]));
export const getArcadeGame = (id: ArcadeGameId): ArcadeGameDef => GAME_MAP.get(id) ?? ARCADE_GAMES[0];
export const getArcadeGamesByCategory = (category: ArcadeCategory): ArcadeGameDef[] => ARCADE_GAMES.filter((g) => g.category === category);
export const isMultiplayerGameId = (id: string): id is MultiplayerGameId => id === 'vanishing_ttt' || id === 'connect_4';
export const isPlayableSoloGameId = (id: string): id is Extract<SoloGameId, 'treat_merge' | 'treat_path' | 'unblock_freya'> =>
  id === 'treat_merge' || id === 'treat_path' || id === 'unblock_freya';
