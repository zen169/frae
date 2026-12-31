/** Couple identity, device unlock profile, sync status, and shared activity log types. */

export interface CouplePlayer {
  id: string;
  name: string;
  emoji: string;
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
  emoji: string;
  message: string;
  createdAt: number;
}

