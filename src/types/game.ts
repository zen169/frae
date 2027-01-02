import type { ActivityItem, MultiplayerSession } from './couple';

export type {
  ActivityItem,
  ActivityKind,
  ArcadeCategory,
  ArcadeGameId,
  CouplePlayer,
  DeviceProfile,
  MultiplayerExtra,
  MultiplayerGameId,
  MultiplayerSession,
  MultiplayerStatus,
  SoloGameId,
  SyncStatus
} from './couple';

export type {
  ActionBarItem,
  BubbleItem,
  ConsumeStyle,
  FeedingEvent,
  FoodCategory,
  FoodItem,
  FoodStoreCategoryDef,
  ParticleItem,
  ShopItem,
  ShopTab,
  TouchRewardConfig
} from './items';

/** Parts of Freya that trigger distinct touch reactions & rewards. */
export type TouchPart = 'head' | 'nose' | 'body' | 'paw';

/** Active high-level body pose for Freya (AnimationMixer clip or procedural blend). */
export type FreyaPose = 'stand' | 'sit' | 'lay' | 'sleep' | 'sleepBelly';

/** Interactive pose command triggered from the Chat Bubble pose menu. */
export type PoseCommand = FreyaPose | 'happy' | 'auto';

/** Named 3D Blender-compatible nodes/bones mapped on both template and custom .glb models. */
export type FreyaNodeName =
  | 'FreyaRoot' | 'Body' | 'Spine' | 'Head' | 'HeadMesh' | 'Neck' | 'Snout' | 'Jaw' | 'Nose'
  | 'Tongue' | 'Eye_L' | 'Eye_R' | 'Eyelid_Upper_L' | 'Eyelid_Upper_R' | 'Eyelid_Lower_L' | 'Eyelid_Lower_R'
  | 'Eyebrow_L' | 'Eyebrow_R' | 'Ear_L' | 'Ear_R'
  | 'Anchor_Hat' | 'Anchor_Glasses' | 'Anchor_Collar' | 'Anchor_Outfit' | 'Tail' | 'Tail_Mid' | 'Tail_Tip'
  | 'Paw_FL' | 'Paw_FR' | 'Paw_BL' | 'Paw_BR'
  | 'Leg_FL' | 'Leg_FR' | 'Leg_BL' | 'Leg_BR' | 'Collar';

/** Sound cues played via preloaded MP3s (src/config/soundConfig.ts) with distinct Web Audio synth foley. */
export type SoundKind =
  | 'yip' | 'boop' | 'giggle' | 'hop' | 'paw_hop' | 'tap' | 'chomp'
  | 'bubble' | 'levelup' | 'catch' | 'hazard' | 'gameOver' | 'affection'
  | 'pickup' | 'land' | 'flush' | 'scrub' | 'waterSpray'
  | 'splash' | 'cabinet_open' | 'cabinet_close' | 'lamp_click'
  | 'snore' | 'tummy_growl' | 'flies_buzz' | 'bubble_scrub' | 'water_shake'
  | 'potty_water' | 'toilet' | 'eat_crunch' | 'drink_slurp' | 'gulp' | 'buy_coin'
  | 'kiss' | 'hug' | 'bark' | 'pet_purr' | 'wag' | 'curtain_slide' | 'curtain_swish'
  | 'equip_cloth' | 'equip_decor' | 'claim_reward' | 'note_save'
  | 'card_flip' | 'token_drop' | 'pipe_turn' | 'block_slide'
  | 'bowl_shuffle' | 'merge_pop' | 'squeak_pop';

export type ActionId = 'feed' | 'pet' | 'bath' | 'sleep' | 'shop' | 'play';
export type ActiveRoom = 'house' | 'kitchen' | 'toilet' | 'bedroom';
export type NeedKey = 'hunger' | 'energy' | 'happiness' | 'hygiene';

export interface PetNeeds {
  hunger: number; // 0..100
  energy: number; // 0..100
  happiness: number; // 0..100
  hygiene: number; // 0..100 composite (70% cleanliness + 30% bladder)
  cleanliness: number; // 0..100 bath cleanliness
  bladder: number; // 0..100 potty relief
}

export type ToiletPhase = 'idle' | 'entering' | 'privacy' | 'exiting';

export type WardrobeSlot = 'hat' | 'glasses' | 'collar' | 'outfit';
export type RoomSlot =
  | 'wallpaper' | 'floor' | 'rug' | 'radio' | 'curtain'
  | 'fridge' | 'table' | 'bowls'
  | 'bathtub' | 'toilet' | 'shower'
  | 'cabinet' | 'lamp' | 'bed';
export type UiMode = 'room' | 'wardrobe' | 'decorate' | 'foodStore' | 'bath';

export interface EquippedWardrobe {
  hat: string | null;
  glasses: string | null;
  collar: string | null;
  outfit: string | null;
}

/** Legacy living-room mirror kept minimal (`lights`/`plant`/`windowTheme` migrated away). */
export interface EquippedRoom {
  rug: string | null;
}

export type RoomDecorMap = Record<string, string | null>;
export type EquippedDecorByRoom = Record<ActiveRoom, RoomDecorMap>;

export type StickyNoteColor = 'yellow' | 'pink' | 'mint' | 'lavender';

export interface StickyNote {
  text: string;
  author: string;
  color: StickyNoteColor;
  updatedAt: number;
}

export type AffectionType = 'kiss' | 'hug';

export interface AffectionEvent {
  id: string;
  type: AffectionType;
  from: string;
  sentAt: number;
}

export interface StreakState {
  count: number;
  lastCompletedDate: string | null; // YYYY-MM-DD in COUPLE_CONFIG.timezone
  todayDate: string; // YYYY-MM-DD
  fedToday: boolean;
  pettedToday: boolean;
  revivesLeft: number; // starts at COUPLE_CONFIG.revivesPerMonth
  reviveMonth: string; // YYYY-MM (auto-resets revivesLeft on month change)
  pendingBrokenCount: number | null;
}

/** Kind of single reward granted by a Level Pass milestone. */
export type LevelRewardKind = 'coins' | 'game' | 'food' | 'command' | 'item';

/** Root persisted & Firestore-synced game state. */
export interface GameState {
  version: number;
  coins: number;
  xp: number;
  level: number;
  claimedLevelRewards: number[];
  arcadeHighScores: Record<string, number>;
  activeMultiplayer: MultiplayerSession | null;
  needs: PetNeeds;
  isSleeping: boolean;
  lastUpdatedAt: number;
  ownedItems: string[];
  foodInventory: Record<string, number>;
  equippedWardrobe: EquippedWardrobe;
  equippedRoom: EquippedRoom;
  equippedDecorByRoom: EquippedDecorByRoom;
  stickyNote: StickyNote;
  lastAffection: AffectionEvent | null;
  streak: StreakState;
  activityLog: ActivityItem[];
  soundMuted: boolean;
  bgmMuted: boolean;
  bgmVolume: number; // 0..1 device-local music volume
  sfxVolume: number; // 0..1 device-local sound effects volume
  radioSpotifyUrl: string | null;
  radioUpdatedBy: string | null;
  totalTouches: number;
}
