import type { ActionBarItem, GameState, NeedKey, TouchPart, TouchRewardConfig } from '../types/game';
import { THEME_CONFIG } from './themeConfig';

/**
 * Core gameplay text, starting values, decay rates, rewards, and action bar items.
 */
export const GAME_CONFIG = {
  appName: 'Frae',
  petName: 'Freya',
  storageKey: 'frae_game_state_v2',
  stateVersion: 2,

  startingState: {
    version: 2,
    coins: 160,
    xp: 20,
    level: 1,
    needs: {
      hunger: 82,
      energy: 86,
      happiness: 88,
      hygiene: 90
    },
    isSleeping: false,
    lastUpdatedAt: Date.now(),
    ownedItems: [],
    equippedWardrobe: { hat: null, glasses: null, collar: null },
    equippedRoom: { rug: null, plant: null, lights: null, windowTheme: null },
    streak: { currentDays: 1, lastCheckInIso: null },
    soundMuted: false,
    totalTouches: 0
  } satisfies GameState,

  /** XP required to advance from `level` to `level + 1`. */
  baseXpPerLevel: 100,
  xpStepPerLevel: 40,
  levelUpCoinBonus: 50,

  /** Gentle real-time decay/recovery per minute so the game feels cozy, not stressful. */
  decayIntervalMs: 30_000,
  decayPerMinute: {
    hunger: 0.45,
    energy: 0.35,
    happiness: 0.3,
    hygiene: 0.25
  } satisfies Record<NeedKey, number>,
  sleepEnergyPerMinute: 4.5,
  sleepDecayMultiplier: 0.35,

  bathBubbleReward: {
    hygiene: 8,
    happiness: 2,
    xp: 5,
    coins: 2
  },

  needMeta: [
    { key: 'hunger' as NeedKey, label: 'Food', emoji: '\uD83C\uDF57', color: '#F4A261' },
    { key: 'energy' as NeedKey, label: 'Energy', emoji: '\u26A1', color: '#8B79D9' },
    { key: 'happiness' as NeedKey, label: 'Happy', emoji: '\u2764\uFE0F', color: '#F07D62' },
    { key: 'hygiene' as NeedKey, label: 'Clean', emoji: '\uD83E\uDEE7', color: '#68B2E8' }
  ],

  touchRewards: {
    head: {
      coins: 3,
      xp: 8,
      sound: 'yip',
      particleEmojis: ['\u2764\uFE0F', '\uD83E\uDDE1', '\u2728'],
      particleColor: THEME_CONFIG.hud.accentCoral,
      particleCount: 4
    },
    nose: {
      coins: 4,
      xp: 10,
      sound: 'boop',
      particleEmojis: ['\u2B50', '\u2728', '\uD83D\uDC3E'],
      particleColor: THEME_CONFIG.hud.accentHoney,
      particleCount: 3
    },
    body: {
      coins: 2,
      xp: 6,
      sound: 'giggle',
      particleEmojis: ['\u2728', '\uD83C\uDFB5', '\uD83E\uDDE1'],
      particleColor: THEME_CONFIG.hud.accentMint,
      particleCount: 4
    },
    paw: {
      coins: 2,
      xp: 7,
      sound: 'hop',
      particleEmojis: ['\uD83D\uDC3E', '\u2B50'],
      particleColor: THEME_CONFIG.hud.accentSky,
      particleCount: 3
    }
  } satisfies Record<TouchPart, TouchRewardConfig>,

  touchToasts: {
    head: 'Freya loves head pats!',
    nose: 'Boop!',
    body: 'Tickle giggle!',
    paw: 'High paw!'
  } satisfies Record<TouchPart, string>,

  maxActiveParticles: 24,
  toastDurationMs: 1750,

  actionBarItems: [
    { id: 'feed', label: 'Feed', accentBg: '#FFE8D4', accentText: '#C9672A', hint: 'Choose a treat for Freya!' },
    { id: 'pet', label: 'Pet', accentBg: '#FFE1DC', accentText: '#C95443', hint: 'Freya loves head pats!' },
    { id: 'bath', label: 'Bath', accentBg: '#DFF2FF', accentText: '#2F79AE', hint: 'Pop bubbles to clean Freya!' },
    { id: 'sleep', label: 'Sleep', accentBg: '#EAE4FF', accentText: '#5F4EA3', hint: 'Sweet dreams, Freya!' },
    { id: 'shop', label: 'Shop', accentBg: '#FFF1CE', accentText: '#A87918', hint: 'Wardrobe & Room Shop' },
    { id: 'play', label: 'Play', accentBg: '#DCF5E8', accentText: '#2D8560', hint: 'Mini-games coming in Step 3!' }
  ] satisfies ActionBarItem[]
} as const;
