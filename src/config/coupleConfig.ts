import type { CouplePlayer } from '../types/couple';

/**
 * Editable couple & room settings.
 * Change your secret PIN, display names/icons, timezone, or monthly revives here.
 */
export const COUPLE_CONFIG = {
  /** Shared 4-digit PIN used for the Couple Gate and Firestore room path. */
  secretPin: '0914',

  /** Players selectable on the "Who's playing?" unlock screen. */
  players: [
    { id: 'p1', name: 'Zen', iconPath: '/assets/icons/player_1.svg' },
    { id: 'p2', name: 'Shin', iconPath: '/assets/icons/player_2.svg' }
  ] satisfies readonly CouplePlayer[],

  /** IANA timezone used for daily streak reset and month rollovers. */
  timezone: 'Asia/Manila',

  /** TikTok-style streak revives granted at the start of every calendar month. */
  revivesPerMonth: 5,

  /** Maximum shared activity entries kept inside the single Firestore state doc. */
  maxActivityLog: 25,

  /** LocalStorage key storing this device's unlocked couple profile. */
  deviceProfileKey: 'frae_device_profile',

  /** Firestore collection & doc prefix for the shared room. */
  firestoreCollection: 'rooms',
  firestoreRoomPrefix: 'frae_room_'
} as const;

/** Build the shared Firestore room document ID from the active couple PIN. */
export function getRoomDocId(pin: string = COUPLE_CONFIG.secretPin): string {
  return `${COUPLE_CONFIG.firestoreRoomPrefix}${pin}`;
}

