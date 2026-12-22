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
export type SoundKind = 'yip' | 'boop' | 'giggle' | 'hop' | 'tap';

/** Action bar button identifiers (Step 1 placeholders, wired in Step 2+). */
export type ActionId = 'feed' | 'pet' | 'bath' | 'sleep' | 'shop' | 'play';

export interface PetNeeds {
  hunger: number; // 0..100 (Step 2+)
  happiness: number; // 0..100 (Step 2+)
  cleanliness: number; // 0..100 (Step 2+)
  energy: number; // 0..100 (Step 2+)
}

export interface StreakState {
  currentDays: number; // Step 2+/4 placeholder
  lastCheckInIso: string | null;
}

/** Root persisted game state (localStorage now; Firebase sync in Step 4). */
export interface GameState {
  version: number;
  coins: number;
  xp: number;
  level: number;
  needs: PetNeeds;
  streak: StreakState;
  soundMuted: boolean;
  totalTouches: number;
}

export interface TouchReactionEvent {
  id: number;
  part: TouchPart;
  timestamp: number;
  screenX: number; // normalized 0..1 within phone frame
  screenY: number; // normalized 0..1 within phone frame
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

