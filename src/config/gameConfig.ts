import type { ActionBarItem, GameState, TouchPart, TouchRewardConfig } from '../types/game';
import { THEME_CONFIG } from './themeConfig';

/**
 * Core gameplay text, starting values, touch rewards, particle presets, and action bar items.
 */
export const GAME_CONFIG = {
  appName: 'Frae',
  petName: 'Freya',
  storageKey: 'frae_game_state_v1',
  stateVersion: 1,

  startingState: {
    version: 1,
    coins: 120,
    xp: 20,
    level: 1,
    needs: {
      hunger: 82,
      happiness: 88,
      cleanliness: 90,
      energy: 86
    },
    streak: {
      currentDays: 1,
      lastCheckInIso: null
    },
    soundMuted: false,
    totalTouches: 0
  } satisfies GameState,

  /** XP required to advance from `level` to `level + 1`. */
  baseXpPerLevel: 100,
  xpStepPerLevel: 40,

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
  toastDurationMs: 1650,

  actionBarItems: [
    { id: 'feed', label: 'Feed', accentBg: '#FFE8D4', accentText: '#C9672A', hint: 'Feeding coming in Step 2' },
    { id: 'pet', label: 'Pet', accentBg: '#FFE1DC', accentText: '#C95443', hint: 'Tap Freya directly to pet!' },
    { id: 'bath', label: 'Bath', accentBg: '#DFF2FF', accentText: '#2F79AE', hint: 'Bath time coming in Step 2' },
    { id: 'sleep', label: 'Sleep', accentBg: '#EAE4FF', accentText: '#5F4EA3', hint: 'Cozy nap coming in Step 2' },
    { id: 'shop', label: 'Shop', accentBg: '#FFF1CE', accentText: '#A87918', hint: 'Shop coming in Step 3' },
    { id: 'play', label: 'Play', accentBg: '#DCF5E8', accentText: '#2D8560', hint: 'Mini-games coming in Step 3' }
  ] satisfies ActionBarItem[]
} as const;

