/** Parts of Freya that trigger distinct touch reactions & rewards. */
export type TouchPart = 'head' | 'nose' | 'body' | 'paw';

/** Named 3D Blender-compatible nodes mapped on both template and custom .glb models. */
export type FreyaNodeName =
  | 'FreyaRoot'
  | 'Body'
  | 'Head'
  | 'HeadMesh'
  | 'Snout'
  | 'Nose'
  | 'Tongue'
  | 'Eye_L'
  | 'Eye_R'
  | 'Ear_L'
  | 'Ear_R'
  | 'Anchor_Hat'
  | 'Anchor_Glasses'
  | 'Tail'
  | 'Paw_FL'
  | 'Paw_FR'
  | 'Paw_BL'
  | 'Paw_BR'
  | 'Collar';

/** Sound cues synthesized by src/utils/sound.ts. */
export type SoundKind =
  | 'yip'
  | 'boop'
  | 'giggle'
  | 'hop'
  | 'tap'
  | 'chomp'
  | 'bubble'
  | 'levelup'
  | 'catch'
  | 'hazard'
  | 'gameOver'
  | 'affection';

/** Action bar button identifiers. */
export type ActionId = 'feed' | 'pet' | 'bath' | 'sleep' | 'shop' | 'play';

export type NeedKey = 'hunger' | 'energy' | 'happiness' | 'hygiene';

export interface PetNeeds {
  hunger: number; // 0..100
  energy: number; // 0..100
  happiness: number; // 0..100
  hygiene: number; // 0..100
}

export type WardrobeSlot = 'hat' | 'glasses' | 'collar';
export type RoomSlot = 'rug' | 'plant' | 'lights' | 'windowTheme';

export interface EquippedWardrobe {
  hat: string | null;
  glasses: string | null;
  collar: string | null;
}

export interface EquippedRoom {
  rug: string | null;
  plant: string | null;
  lights: string | null;
  windowTheme: string | null;
}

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
  currentDays: number;
  lastCheckInIso: string | null;
}

/** Root persisted game state (localStorage now; Firebase sync in Step 4). */
export interface GameState {
  version: number;
  coins: number;
  xp: number;
  level: number;
  highScore: number;
  needs: PetNeeds;
  isSleeping: boolean;
  lastUpdatedAt: number;
  ownedItems: string[];
  equippedWardrobe: EquippedWardrobe;
  equippedRoom: EquippedRoom;
  stickyNote: StickyNote;
  lastAffection: AffectionEvent | null;
  streak: StreakState;
  soundMuted: boolean;
  totalTouches: number;
}

export interface FoodItem {
  id: string;
  name: string;
  emoji: string;
  price: number;
  hungerRestore: number;
  happinessRestore: number;
  xpReward: number;
  coinBonus: number;
}

export interface ShopItem {
  id: string;
  name: string;
  emoji: string;
  price: number;
  category: 'wardrobe' | 'room';
  slot: WardrobeSlot | RoomSlot;
  color: string;
  accentColor?: string;
}

export interface MiniGameItemConfig {
  id: string;
  name: string;
  emoji: string;
  points: number;
  isHazard: boolean;
  weight: number;
  sizePx: number;
}

export interface ParticleItem {
  id: number;
  emoji: string;
  color: string;
  xPct: number;
  yPct: number;
  driftX: number;
  sizePx: number;
  durationMs: number;
  delayMs: number;
}

export interface BubbleItem {
  id: number;
  xPct: number;
  yPct: number;
  sizePx: number;
}

export interface ActionBarItem {
  id: ActionId;
  label: string;
  accentBg: string;
  accentText: string;
  hint: string;
}

export interface TouchRewardConfig {
  coins: number;
  xp: number;
  sound: SoundKind;
  particleEmojis: string[];
  particleColor: string;
  particleCount: number;
}
