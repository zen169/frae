import { BATHROOM_CONFIG } from '../config/bathroomConfig';
import { COUPLE_CONFIG } from '../config/coupleConfig';
import { GAME_CONFIG, xpFromStatGain } from '../config/gameConfig';
import { getDuplicateGiftBonus, getLevelReward, getRewardGiftItem, type GrantedLevelReward } from '../config/levelRewardsConfig';
import { DEFAULT_FOOD_INVENTORY } from '../config/shopConfig';
import type {
  ActiveRoom, ActivityItem, ActivityKind, EquippedDecorByRoom, EquippedRoom,
  GameState, PetNeeds, RoomDecorMap
} from '../types/game';
import { parseSpotifyEmbed } from './spotifyEmbed';
import { normalizeStreak } from './streakHelpers';

const ROOM_KEYS: readonly ActiveRoom[] = ['house', 'kitchen', 'toilet', 'bedroom'];
const LEGACY_ROOM_SLOTS: readonly (keyof EquippedRoom)[] = ['rug', 'plant', 'lights', 'windowTheme'];

function sanitizeFoodInventory(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ...DEFAULT_FOOD_INVENTORY };
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.max(0, Math.floor(v));
  }
  return out;
}

function sanitizeRoomMap(raw: unknown): RoomDecorMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: RoomDecorMap = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'string' || v === null) out[k] = v;
  }
  return out;
}

/** Migrate v4 `equippedRoom` safely into `equippedDecorByRoom.house` without losing equipped items. */
function migrateDecorState(
  rawByRoom: Partial<EquippedDecorByRoom> | undefined,
  rawLegacyHouse: Partial<EquippedRoom> | undefined,
  baseLegacy: EquippedRoom
): { equippedDecorByRoom: EquippedDecorByRoom; equippedRoom: EquippedRoom } {
  const legacy: EquippedRoom = { ...baseLegacy, ...(rawLegacyHouse ?? {}) };
  const byRoom: EquippedDecorByRoom = { house: {}, kitchen: {}, toilet: {}, bedroom: {} };
  for (const r of ROOM_KEYS) byRoom[r] = sanitizeRoomMap(rawByRoom?.[r]);
  if (!rawByRoom || !rawByRoom.house) {
    for (const slot of LEGACY_ROOM_SLOTS) if (legacy[slot]) byRoom.house[slot] = legacy[slot];
  }
  const syncedLegacy: EquippedRoom = { ...legacy };
  for (const slot of LEGACY_ROOM_SLOTS) {
    if (slot in byRoom.house) syncedLegacy[slot] = byRoom.house[slot] ?? null;
  }
  return { equippedDecorByRoom: byRoom, equippedRoom: syncedLegacy };
}

export function getXpForNextLevel(level: number): number { return GAME_CONFIG.baseXpPerLevel + (level - 1) * GAME_CONFIG.xpStepPerLevel; }
export function clampNeed(val: number): number { return Math.max(0, Math.min(100, val)); }
export function computeCompositeHygiene(cleanliness: number, bladder: number): number {
  const w = BATHROOM_CONFIG.hygieneWeights;
  return Math.round(clampNeed(cleanliness * w.cleanliness + bladder * w.bladder));
}
function migrateNeeds(raw: Partial<PetNeeds> | undefined, base: PetNeeds): PetNeeds {
  const legacyHygiene = typeof raw?.hygiene === 'number' ? clampNeed(raw.hygiene) : base.hygiene;
  const cleanliness = typeof raw?.cleanliness === 'number' ? clampNeed(raw.cleanliness) : legacyHygiene;
  const bladder = typeof raw?.bladder === 'number' ? clampNeed(raw.bladder) : legacyHygiene;
  return { ...base, ...(raw ?? {}), cleanliness, bladder, hygiene: computeCompositeHygiene(cleanliness, bladder) };
}
/** Compute live decayed needs purely from `lastUpdatedAt` without mutating or writing state. */
export function computeDecayedNeeds(state: GameState, now: number): PetNeeds {
  const elapsedMin = Math.max(0, (now - (state.lastUpdatedAt || now)) / 60_000), w = state.needs;
  if (elapsedMin < 0.05) return { ...w, hygiene: computeCompositeHygiene(w.cleanliness, w.bladder) };
  const mult = state.isSleeping ? GAME_CONFIG.sleepDecayMultiplier : 1, d = GAME_CONFIG.decayPerMinute;
  const cleanliness = clampNeed(w.cleanliness - d.cleanliness * mult * elapsedMin);
  const bladder = clampNeed(w.bladder - d.bladder * mult * elapsedMin);
  return {
    hunger: clampNeed(w.hunger - d.hunger * mult * elapsedMin),
    happiness: clampNeed(w.happiness - d.happiness * mult * elapsedMin),
    cleanliness, bladder, hygiene: computeCompositeHygiene(cleanliness, bladder),
    energy: state.isSleeping ? clampNeed(w.energy + GAME_CONFIG.sleepEnergyPerMinute * elapsedMin) : clampNeed(w.energy - d.energy * elapsedMin)
  };
}
export interface XpLevelResult {
  coins: number; xp: number; level: number; ownedItems: string[];
  leveledUp: boolean; newLevel: number; bonusCoins: number; gainedRewards: GrantedLevelReward[];
}
export function applyElapsedDecayWithRewards(state: GameState, now: number): { state: GameState; sleepRewards: GrantedLevelReward[]; bonusCoins: number } {
  const elapsedMin = Math.max(0, (now - (state.lastUpdatedAt || now)) / 60_000);
  if (elapsedMin < 0.05) return { state, sleepRewards: [], bonusCoins: 0 };
  const nextNeeds = computeDecayedNeeds(state, now);
  const sleepXp = state.isSleeping ? xpFromStatGain(Math.max(0, nextNeeds.energy - state.needs.energy), GAME_CONFIG.xpPerStatPoint.energy) : 0;
  if (sleepXp <= 0) return { state: { ...state, needs: nextNeeds, lastUpdatedAt: now }, sleepRewards: [], bonusCoins: 0 };
  const prog = applyXpAndLevel(state, sleepXp, 0);
  return { state: { ...state, coins: prog.coins, xp: prog.xp, level: prog.level, ownedItems: prog.ownedItems, needs: nextNeeds, lastUpdatedAt: now }, sleepRewards: prog.gainedRewards, bonusCoins: prog.bonusCoins };
}
export function applyElapsedDecay(state: GameState, now: number): GameState { return applyElapsedDecayWithRewards(state, now).state; }
export function applyXpAndLevel(prev: GameState, xpGain: number, coinGain: number): XpLevelResult {
  let nextXp = prev.xp + xpGain, nextLevel = prev.level, bonusCoins = 0, needed = getXpForNextLevel(nextLevel);
  const ownedItems = [...prev.ownedItems], gainedRewards: GrantedLevelReward[] = [];
  while (nextXp >= needed) {
    nextXp -= needed; nextLevel += 1;
    const reward = getLevelReward(nextLevel), giftItem = getRewardGiftItem(reward);
    const giftAlreadyOwned = Boolean(giftItem && ownedItems.includes(giftItem.id));
    if (giftItem && !giftAlreadyOwned) ownedItems.push(giftItem.id);
    const duplicateBonusCoins = giftItem && giftAlreadyOwned ? getDuplicateGiftBonus(giftItem.price) : 0;
    const totalCoinsForLevel = reward.coins + duplicateBonusCoins;
    bonusCoins += totalCoinsForLevel;
    gainedRewards.push({ reward, giftItem, giftAlreadyOwned, duplicateBonusCoins, totalCoinsForLevel });
    needed = getXpForNextLevel(nextLevel);
  }
  return { coins: Math.max(0, prev.coins + coinGain + bonusCoins), xp: nextXp, level: nextLevel, ownedItems, leveledUp: gainedRewards.length > 0, newLevel: nextLevel, bonusCoins, gainedRewards };
}

/** Prepend a shared activity item capped at `COUPLE_CONFIG.maxActivityLog`. */
export function appendActivity(
  log: ActivityItem[], kind: ActivityKind, actor: string, emoji: string, message: string, now: number = Date.now()
): ActivityItem[] {
  const entry: ActivityItem = { id: `${now}-${Math.random().toString(36).slice(2, 7)}`, kind, actor, emoji, message, createdAt: now };
  return [entry, ...log].slice(0, COUPLE_CONFIG.maxActivityLog);
}

export interface LocalAudioPrefs {
  soundMuted: boolean;
  bgmMuted: boolean;
  bgmVolume: number;
  sfxVolume: number;
}

const clampUnit = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : fallback;

/** Merge a partial persisted/remote document safely onto defaults, preserving device-local audio prefs. */
export function mergeGameState(
  parsed: Partial<GameState> | null | undefined,
  now: number = Date.now(),
  localAudio?: LocalAudioPrefs
): GameState {
  const base = structuredClone(GAME_CONFIG.startingState);
  const src = parsed ?? {};
  const { equippedDecorByRoom, equippedRoom } = migrateDecorState(src.equippedDecorByRoom, src.equippedRoom, base.equippedRoom);
  return {
    ...base,
    ...src,
    version: GAME_CONFIG.stateVersion,
    needs: migrateNeeds(src.needs, base.needs),
    ownedItems: Array.isArray(src.ownedItems) ? src.ownedItems : base.ownedItems,
    foodInventory: sanitizeFoodInventory(src.foodInventory),
    equippedWardrobe: { ...base.equippedWardrobe, ...(src.equippedWardrobe ?? {}), outfit: src.equippedWardrobe?.outfit ?? null },
    equippedRoom,
    equippedDecorByRoom,
    stickyNote: { ...base.stickyNote, ...(src.stickyNote ?? {}) },
    lastAffection: src.lastAffection ?? null,
    highScore: typeof src.highScore === 'number' ? src.highScore : 0,
    streak: normalizeStreak(src.streak, now),
    activityLog: Array.isArray(src.activityLog) ? src.activityLog.slice(0, COUPLE_CONFIG.maxActivityLog) : [],
    soundMuted: localAudio ? localAudio.soundMuted : Boolean(src.soundMuted),
    bgmMuted: localAudio ? localAudio.bgmMuted : Boolean(src.bgmMuted),
    bgmVolume: localAudio ? clampUnit(localAudio.bgmVolume, base.bgmVolume) : clampUnit(src.bgmVolume, base.bgmVolume),
    sfxVolume: localAudio ? clampUnit(localAudio.sfxVolume, base.sfxVolume) : clampUnit(src.sfxVolume, base.sfxVolume),
    radioSpotifyUrl: typeof src.radioSpotifyUrl === 'string' ? (parseSpotifyEmbed(src.radioSpotifyUrl)?.canonicalUrl ?? null) : null,
    radioUpdatedBy: typeof src.radioUpdatedBy === 'string' ? src.radioUpdatedBy : null
  };
}

export function loadGameState(): GameState {
  try {
    const raw = window.localStorage.getItem(GAME_CONFIG.storageKey);
    return mergeGameState(raw ? (JSON.parse(raw) as Partial<GameState>) : null, Date.now());
  } catch { return mergeGameState(null, Date.now()); }
}

export function persistGameState(state: GameState): void {
  try { window.localStorage.setItem(GAME_CONFIG.storageKey, JSON.stringify(state)); } catch { /* ignore */ }
}
