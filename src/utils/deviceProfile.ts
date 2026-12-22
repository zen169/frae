import { COUPLE_CONFIG } from '../config/coupleConfig';
import type { CouplePlayer, DeviceProfile } from '../types/couple';

/** Find a player definition in coupleConfig by ID. */
export function findPlayerById(id: string | null | undefined): CouplePlayer | null {
  if (!id) return null;
  return COUPLE_CONFIG.players.find((p) => p.id === id) ?? null;
}

/** Load the unlocked player profile for this device; returns null if missing or PIN changed. */
export function loadDevicePlayer(): CouplePlayer | null {
  try {
    const raw = window.localStorage.getItem(COUPLE_CONFIG.deviceProfileKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DeviceProfile>;
    if (parsed.unlockedPin !== COUPLE_CONFIG.secretPin) return null;
    return findPlayerById(parsed.playerId);
  } catch {
    return null;
  }
}

/** Persist this device's unlocked couple identity locally. */
export function saveDevicePlayer(playerId: string): CouplePlayer | null {
  const player = findPlayerById(playerId);
  if (!player) return null;
  const profile: DeviceProfile = {
    playerId: player.id,
    unlockedPin: COUPLE_CONFIG.secretPin,
    unlockedAt: Date.now()
  };
  try {
    window.localStorage.setItem(COUPLE_CONFIG.deviceProfileKey, JSON.stringify(profile));
  } catch {
    // Ignore storage errors in private browsing mode.
  }
  return player;
}

/** Clear local unlock state so the device must re-enter the couple PIN. */
export function clearDeviceProfile(): void {
  try {
    window.localStorage.removeItem(COUPLE_CONFIG.deviceProfileKey);
  } catch {
    // Ignore storage errors.
  }
}

