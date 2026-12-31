/** Couple identity, device unlock profile, sync status, and shared activity log types. */

export interface CouplePlayer {
  id: string;
  name: string;
  iconPath: string;
}

export interface DeviceProfile {
  playerId: string;
  unlockedPin: string;
  unlockedAt: number;
}

export type SyncStatus = 'live' | 'local';

export type ActivityKind =
  | 'feed'
  | 'pet'
  | 'bath'
  | 'potty'
  | 'sleep'
  | 'wake'
  | 'minigame'
  | 'arcade'
  | 'note'
  | 'affection'
  | 'streak_complete'
  | 'streak_revive'
  | 'shop'
  | 'radio'
  | 'level';

export interface ActivityItem {
  id: string;
  kind: ActivityKind;
  actor: string;
  /** Custom icon path (`/assets/...`) or `lucide:...` token. */
  iconPath?: string;
  /** Legacy field preserved strictly as optional read-compatibility for older Firestore docs. */
  emoji?: string;
  message: string;
  createdAt: number;
}

export type ArcadeCategory = 'multiplayer' | 'solo';
export type MultiplayerGameId = 'vanishing_ttt' | 'connect_4';
export type SoloGameId = 'treat_merge' | 'treat_path' | 'unblock_freya' | 'shell_game' | 'squeaky_pop' | 'puppy_match';
export type ArcadeGameId = MultiplayerGameId | SoloGameId;
export type MultiplayerStatus = 'pending' | 'active' | 'finished' | 'declined';

/** Plain Firestore-safe extra state (no nested arrays). */
export interface MultiplayerExtra {
  hostQueue?: number[];
  guestQueue?: number[];
  winLine?: number[];
  lastMove?: number;
  lastVanished?: number;
  dropSeq?: number;
  xpEarned?: number;
  happinessGained?: number;
}

/** Synced live 2-player session stored on `GameState.activeMultiplayer`. */
export interface MultiplayerSession {
  matchId: string;
  gameId: MultiplayerGameId;
  host: string;
  guest: string;
  status: MultiplayerStatus;
  turn: string;
  board: number[]; // flat 1D array: 0 = empty, 1 = host, 2 = guest
  extra: MultiplayerExtra;
  winner: string | null; // player name, 'draw', or null while active
  rewardClaimed: boolean;
  updatedAt: number;
}

