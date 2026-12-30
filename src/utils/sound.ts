import { SOUND_FILES } from '../config/soundConfig';
import type { SoundKind } from '../types/game';
import {
  getAudioContext, getSfxVolume, playAudioBuffer, startSprayLoop,
  stopSprayLoop, unlockAudioEngine, updateBgmState, updateSfxState
} from './audioBuffers';
import { buildFallbackSprayBuffer, playSynthFallback } from './soundSynth';

/** Unlock Web Audio + preload buffers + begin BGM loop on first user gesture (iOS Safari safe). */
export function unlockAudio(): void {
  unlockAudioEngine();
}

/** Keep background music mute, sleep-ducking, and volume (`0..1`) synchronized. */
export function syncBgm(muted: boolean, isSleeping: boolean, volume?: number): void {
  updateBgmState(muted, isSleeping, volume);
}

/** Keep SFX mute and live volume (`0..1`) synchronized (also scales active shower spray). */
export function syncSfx(muted: boolean, volume: number): void {
  updateSfxState(muted, volume);
}

/** Start continuous looping shower spray audio (respects mute & SFX volume, iOS Safari safe). */
export function startWaterSpray(muted: boolean): void {
  if (muted || getSfxVolume() <= 0) { stopSprayLoop(); return; }
  startSprayLoop(buildFallbackSprayBuffer);
}

/** Fade out and stop continuous shower spray audio. */
export function stopWaterSpray(): void {
  stopSprayLoop();
}

/** Play real preloaded MP3 cue if available, otherwise crisp synthesized Web Audio fallback. */
export function playSound(kind: SoundKind, muted: boolean): void {
  const sfxScale = getSfxVolume();
  if (muted || sfxScale <= 0) return;
  if (kind === 'waterSpray') { startWaterSpray(false); return; }
  const entry = SOUND_FILES[kind];
  if (entry && playAudioBuffer(entry.file, entry.volume, entry.rateJitter)) return;

  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  playSynthFallback(ctx, kind, sfxScale);
}
