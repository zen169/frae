import type { ArcadeCategory, ArcadeGameId, MultiplayerGameId } from '../types/game';

/**
 * Editable reward & balance definition for every game in the Frae Arcade.
 * Calibrated against Food Store (₱15–₱120) and Wardrobe/Decor (₱65+).
 *
 * IMPORTANT: 2-Player games ALWAYS pay `coins: 0` (even vs Freya Bot)
 * so live multiplayer can never be farmed for money.
 */
export interface ArcadeRewardConfig {
  /** Base ₱ payout (`0` for all 2-player games). */
  coins: number;
  /** Min/max balanced ₱ range displayed & tuned for solo games. */
  coinsMin?: number;
  coinsMax?: number;
  /** Freya Happiness boost granted on match/round completion (proportional XP applies if < 100%). */
  happiness: number;
  /** Multiplier for draw/loss outcomes on 2-player games (`1` = full cozy happiness). */
  nonWinHappinessRatio?: number;
  /** Multiplier when practicing 2-player games vs Freya Bot (`0` coins always enforced). */
  botHappinessRatio?: number;
}

export interface ArcadeGameDef {
  id: ArcadeGameId;
  category: ArcadeCategory;
  title: string;
  icon: string;
  tagline: string;
  accentBg: string;
  accentBorder: string;
  status: 'ready' | 'soon';
  rewards: ArcadeRewardConfig;
}

/** Shared tokens & invite timing for live 2-player arcade matches. */
export const MULTIPLAYER_CONFIG = {
  hostToken: '\uD83E\uDDB4', // Bone
  guestToken: '\uD83E\uDE77', // Pink heart
  hostBg: '#FFF0CE',
  hostBorder: '#E5A94C',
  guestBg: '#FFE3EC',
  guestBorder: '#E685A5',
  botName: 'Freya Bot',
  botEmoji: '\uD83D\uDC36',
  /** Pending invites older than this are treated as expired (no stale banner on late login). */
  inviteTimeoutMs: 60_000,
  /** Brief pause before hinting "Try Freya Bot" while waiting for partner. */
  waitingBotHintMs: 10_000,
  /** Minimum delay for Freya Bot responses so moves feel natural and readable. */
  botMinThinkMs: 480,
  notificationIcon: '/icon-192.png'
} as const;

export const VANISHING_TTT_CONFIG = {
  size: 3,
  maxMarksPerPlayer: 3,
  botThinkMs: 540
} as const;

export const CONNECT_4_CONFIG = {
  rows: 6,
  cols: 7,
  connectLength: 4,
  botThinkMs: 580,
  dropAnimMs: 360
} as const;

export const ARCADE_GAMES: readonly ArcadeGameDef[] = [
  {
    id: 'vanishing_ttt',
    category: 'multiplayer',
    title: 'Vanishing Tic-Tac-Toe',
    icon: '\u2B55',
    tagline: '3 marks max — oldest fades!',
    accentBg: 'linear-gradient(135deg, #FFF5DB 0%, #FFE4B8 100%)',
    accentBorder: '#E6B268',
    status: 'ready',
    rewards: { coins: 0, happiness: 12, nonWinHappinessRatio: 1, botHappinessRatio: 1 }
  },
  {
    id: 'connect_4',
    category: 'multiplayer',
    title: 'Paws Connect 4',
    icon: '\uD83D\uDC3E',
    tagline: 'Drop 4 paws in a row!',
    accentBg: 'linear-gradient(135deg, #FFE8F0 0%, #FFD4E2 100%)',
    accentBorder: '#E499B2',
    status: 'ready',
    rewards: { coins: 0, happiness: 14, nonWinHappinessRatio: 1, botHappinessRatio: 1 }
  },
  {
    id: 'treat_merge',
    category: 'solo',
    title: 'Treat Merge',
    icon: '\uD83C\uDF6A',
    tagline: 'Merge matching treats higher!',
    accentBg: 'linear-gradient(135deg, #FFF3E0 0%, #FFE0B5 100%)',
    accentBorder: '#E8B676',
    status: 'soon',
    rewards: { coins: 12, coinsMin: 12, coinsMax: 45, happiness: 14 }
  },
  {
    id: 'treat_path',
    category: 'solo',
    title: 'Treat Path',
    icon: '\uD83D\uDDFA\uFE0F',
    tagline: 'Connect every tile to the treat!',
    accentBg: 'linear-gradient(135deg, #E6F7EE 0%, #CBEFDB 100%)',
    accentBorder: '#79C49B',
    status: 'soon',
    rewards: { coins: 18, coinsMin: 18, coinsMax: 35, happiness: 12 }
  },
  {
    id: 'unblock_freya',
    category: 'solo',
    title: 'Unblock Freya',
    icon: '\uD83E\uDDF1',
    tagline: 'Slide toys to clear Freya\u2019s way!',
    accentBg: 'linear-gradient(135deg, #EFEAFF 0%, #DFD4FF 100%)',
    accentBorder: '#A996E6',
    status: 'soon',
    rewards: { coins: 18, coinsMin: 18, coinsMax: 38, happiness: 12 }
  },
  {
    id: 'shell_game',
    category: 'solo',
    title: 'Shell Game',
    icon: '\uD83E\uDD64',
    tagline: 'Track the hidden golden bone!',
    accentBg: 'linear-gradient(135deg, #FFF8DC 0%, #FCE9A4 100%)',
    accentBorder: '#DFB64E',
    status: 'soon',
    rewards: { coins: 10, coinsMin: 10, coinsMax: 35, happiness: 10 }
  },
  {
    id: 'squeaky_pop',
    category: 'solo',
    title: 'Squeaky Pop',
    icon: '\uD83C\uDF88',
    tagline: 'Pop squeaky toys in rhythm!',
    accentBg: 'linear-gradient(135deg, #E5F3FF 0%, #CBE5FF 100%)',
    accentBorder: '#7CB6E8',
    status: 'soon',
    rewards: { coins: 10, coinsMin: 10, coinsMax: 35, happiness: 12 }
  },
  {
    id: 'puppy_match',
    category: 'solo',
    title: 'Puppy Match',
    icon: '\uD83C\uDCCF',
    tagline: 'Flip & match cozy puppy pairs!',
    accentBg: 'linear-gradient(135deg, #FFEBF1 0%, #FFD6E3 100%)',
    accentBorder: '#E596B2',
    status: 'soon',
    rewards: { coins: 15, coinsMin: 15, coinsMax: 35, happiness: 12 }
  }
] as const;

const GAME_MAP = new Map<ArcadeGameId, ArcadeGameDef>(ARCADE_GAMES.map((g) => [g.id, g]));

export function getArcadeGame(id: ArcadeGameId): ArcadeGameDef {
  return GAME_MAP.get(id) ?? ARCADE_GAMES[0];
}

export function getArcadeGamesByCategory(category: ArcadeCategory): ArcadeGameDef[] {
  return ARCADE_GAMES.filter((g) => g.category === category);
}

export function isMultiplayerGameId(id: string): id is MultiplayerGameId {
  return id === 'vanishing_ttt' || id === 'connect_4';
}

