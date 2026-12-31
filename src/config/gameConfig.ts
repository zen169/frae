import type {
  ActionBarItem,
  AffectionType,
  GameState,
  NeedKey,
  StickyNoteColor,
  TouchPart,
  TouchRewardConfig
} from '../types/game';
import { COUPLE_CONFIG } from './coupleConfig';
import { DEFAULT_FOOD_INVENTORY } from './shopConfig';
import { THEME_CONFIG } from './themeConfig';

const STARTING_COINS = 50;
const STARTING_LEVEL = 1;

/**
 * Core gameplay text, starting values, decay rates, rewards, couple defaults, and action bar items.
 */
export const GAME_CONFIG = {
  appName: 'Frae',
  petName: 'Freya',
  storageKey: 'frae_game_state_v2',
  stateVersion: 6,
  startingCoins: STARTING_COINS,
  startingLevel: STARTING_LEVEL,

  /** Couple gameplay tuning (editable identity/PIN/timezone live in coupleConfig.ts). */
  couple: {
    defaultAuthor: COUPLE_CONFIG.players[0].name,
    partnerFallbackName: COUPLE_CONFIG.players[1].name,
    stickyNoteMaxLength: 120,
    stickyNoteSnippetLength: 36,
    affectionBannerMs: 3200
  },

  stickyNoteColors: {
    yellow: { bg: '#FFF5BA', border: '#EEDB7E', pin: '#F07D62', text: '#564123' },
    pink: { bg: '#FFE0E9', border: '#F2B8CB', pin: '#E86F91', text: '#592F3E' },
    mint: { bg: '#DCF6E7', border: '#A7DFC0', pin: '#4F9E78', text: '#244A39' },
    lavender: { bg: '#EAE3FF', border: '#C9B9FA', pin: '#8B79D9', text: '#3B3063' }
  } satisfies Record<StickyNoteColor, { bg: string; border: string; pin: string; text: string }>,

  affectionMeta: {
    kiss: {
      label: 'Send Kiss',
      iconPath: '/assets/icons/kiss.svg',
      particleIcons: ['/assets/icons/kiss.svg', '/assets/icons/heart.svg', '/assets/icons/sparkle.svg'],
      color: '#F07D9E',
      sentToast: 'Sent a Kiss to Freya & partner!',
      receivedVerb: 'sent a Kiss!'
    },
    hug: {
      label: 'Send Hug',
      iconPath: '/assets/icons/hug.svg',
      particleIcons: ['/assets/icons/hug.svg', '/assets/icons/heart.svg', '/assets/icons/sparkle.svg'],
      color: '#F4A261',
      sentToast: 'Sent a big cozy Hug!',
      receivedVerb: 'sent a Hug!'
    }
  } satisfies Record<
    AffectionType,
    { label: string; iconPath: string; particleIcons: string[]; color: string; sentToast: string; receivedVerb: string }
  >,

  startingState: {
    version: 6,
    coins: STARTING_COINS,
    xp: 20,
    level: STARTING_LEVEL,
    claimedLevelRewards: [],
    arcadeHighScores: {},
    activeMultiplayer: null,
    needs: { hunger: 82, energy: 86, happiness: 88, hygiene: 90, cleanliness: 90, bladder: 90 },
    isSleeping: false,
    lastUpdatedAt: Date.now(),
    ownedItems: [],
    foodInventory: { ...DEFAULT_FOOD_INVENTORY },
    equippedWardrobe: { hat: null, glasses: null, collar: null, outfit: null },
    equippedRoom: { rug: null },
    equippedDecorByRoom: { house: {}, kitchen: {}, toilet: {}, bedroom: {} },
    stickyNote: {
      text: 'Don\u2019t forget Freya\u2019s extra cuddles today!',
      author: COUPLE_CONFIG.players[0].name,
      color: 'yellow',
      updatedAt: Date.now()
    },
    lastAffection: null,
    streak: {
      count: 0,
      lastCompletedDate: null,
      todayDate: '',
      fedToday: false,
      pettedToday: false,
      revivesLeft: COUPLE_CONFIG.revivesPerMonth,
      reviveMonth: '',
      pendingBrokenCount: null
    },
    activityLog: [],
    soundMuted: false,
    bgmMuted: false,
    bgmVolume: 0.75,
    sfxVolume: 0.85,
    radioSpotifyUrl: null,
    radioUpdatedBy: null,
    totalTouches: 0
  } satisfies GameState,

  /** XP required to advance from `level` to `level + 1`. */
  baseXpPerLevel: 100,
  xpStepPerLevel: 40,

  /** XP awarded per actual clamped stat point restored (0 when stat is already 100%). */
  xpPerStatPoint: { happiness: 2, hunger: 0.8, cleanliness: 0.5, bladder: 0.4, energy: 0.2 },
  touchHappinessBoost: 2,

  /** Gentle real-time decay/recovery per minute so the game feels cozy, not stressful. */
  decayIntervalMs: 30_000,
  decayPerMinute: {
    hunger: 0.45,
    energy: 0.35,
    happiness: 0.3,
    hygiene: 0.25,
    cleanliness: 0.22,
    bladder: 0.36
  },
  sleepEnergyPerMinute: 4.5,
  sleepDecayMultiplier: 0.35,

  bathBubbleReward: { hygiene: 8, coins: 0 },

  needMeta: [
    { key: 'hunger' as NeedKey, label: 'Food', iconPath: '/assets/foods/kibble.svg', color: '#F4A261' },
    { key: 'energy' as NeedKey, label: 'Energy', iconPath: 'lucide:zap', color: '#8B79D9' },
    { key: 'happiness' as NeedKey, label: 'Happy', iconPath: '/assets/icons/heart.svg', color: '#F07D62' },
    { key: 'hygiene' as NeedKey, label: 'Clean', iconPath: 'lucide:droplets', color: '#68B2E8' }
  ],

  touchRewards: {
    head: { coins: 0, sound: 'bark', particleIcons: ['/assets/icons/heart.svg', '/assets/icons/sparkle.svg'], particleColor: THEME_CONFIG.hud.accentCoral, particleCount: 4 },
    nose: { coins: 0, sound: 'boop', particleIcons: ['/assets/icons/star.svg', '/assets/icons/sparkle.svg', '/assets/icons/paw.svg'], particleColor: THEME_CONFIG.hud.accentHoney, particleCount: 3 },
    body: { coins: 0, sound: 'pet_purr', particleIcons: ['/assets/icons/sparkle.svg', 'lucide:music', '/assets/icons/heart.svg'], particleColor: THEME_CONFIG.hud.accentMint, particleCount: 4 },
    paw: { coins: 0, sound: 'hop', particleIcons: ['/assets/icons/paw.svg', '/assets/icons/star.svg'], particleColor: THEME_CONFIG.hud.accentSky, particleCount: 3 }
  } satisfies Record<TouchPart, TouchRewardConfig>,

  touchToasts: {
    head: 'Freya loves head pats!',
    nose: 'Boop!',
    body: 'Tickle giggle!',
    paw: 'High paw!'
  } satisfies Record<TouchPart, string>,

  maxActiveParticles: 24,
  toastDurationMs: 1750,

  /** Bottom nav stat gain count-up, glitter particles, and percentage badge timings. */
  statFeedback: {
    countUpStepMs: 40,
    countUpMinStepMs: 16,
    countUpMaxDurationMs: 1100,
    percentShowDurationMs: 2600,
    allPercentShowDurationMs: 3200,
    percentHoldAfterGainMs: 1500,
    glitterDurationMs: 1350
  },

  actionBarItems: [
    { id: 'feed', label: 'Feed', accentBg: '#FFE8D4', accentText: '#C9672A', hint: 'Choose a treat for Freya!' },
    { id: 'pet', label: 'Pet', accentBg: '#FFE1DC', accentText: '#C95443', hint: 'Freya loves head pats!' },
    { id: 'bath', label: 'Bath', accentBg: '#DFF2FF', accentText: '#2F79AE', hint: 'Pop bubbles to clean Freya!' },
    { id: 'sleep', label: 'Sleep', accentBg: '#EAE4FF', accentText: '#5F4EA3', hint: 'Sweet dreams, Freya!' },
    { id: 'shop', label: 'Shop', accentBg: '#FFF1CE', accentText: '#A87918', hint: 'Wardrobe & Room Shop' },
    { id: 'play', label: 'Play', accentBg: '#DCF5E8', accentText: '#2D8560', hint: 'Arcade Games!' }
  ] satisfies ActionBarItem[]
} as const;

/** Compute whole XP strictly from actual clamped stat points restored (`0` when delta <= 0). */
export function xpFromStatGain(actualDelta: number, xpPerStatPoint: number): number {
  return actualDelta <= 0 || xpPerStatPoint <= 0 ? 0 : Math.round(actualDelta * xpPerStatPoint);
}
