import { useEffect, useRef } from 'react';
import { MOOD_AUDIO_CONFIG } from '../config/soundConfig';
import type { ActiveRoom, PetNeeds, ToiletPhase, UiMode } from '../types/game';
import { playSound, syncBgm, syncSfx } from '../utils/sound';

interface UseMoodAudioParams {
  bgmMuted: boolean;
  bgmVolume: number;
  hasSpotifyRadio: boolean;
  soundMuted: boolean;
  sfxVolume: number;
  activeRoom: ActiveRoom;
  isSleeping: boolean;
  isWardrobe: boolean;
  uiMode: UiMode;
  toiletPhase: ToiletPhase;
  anyModal: boolean;
  needs: PetNeeds;
}

const randBetween = (minMs: number, maxMs: number) => minMs + Math.random() * (maxMs - minMs);

/**
 * Coordinates cozy BGM loop/ducking, SFX volume scaling, Wardrobe cabinet cues,
 * sleeping snores, hungry tummy growls, and dirty buzzing fly audio.
 */
export function useMoodAudio({
  bgmMuted, bgmVolume, hasSpotifyRadio, soundMuted, sfxVolume, activeRoom, isSleeping, isWardrobe, uiMode, toiletPhase, anyModal, needs
}: UseMoodAudioParams): void {
  const prevWardrobeRef = useRef(isWardrobe);
  const effectiveSfxMuted = soundMuted || sfxVolume <= 0;
  const soundMutedRef = useRef(effectiveSfxMuted);
  soundMutedRef.current = effectiveSfxMuted;

  // Pause/fade out built-in cozy BGM automatically while Spotify Radio is active.
  useEffect(() => {
    syncBgm(bgmMuted || hasSpotifyRadio, isSleeping, bgmVolume);
  }, [bgmMuted, bgmVolume, hasSpotifyRadio, isSleeping]);

  // Keep global SFX & continuous shower spray gain synchronized with device-local slider.
  useEffect(() => {
    syncSfx(soundMuted, sfxVolume);
  }, [soundMuted, sfxVolume]);

  // Play cabinet open / close on every Wardrobe enter/exit transition.
  useEffect(() => {
    if (prevWardrobeRef.current === isWardrobe) return;
    prevWardrobeRef.current = isWardrobe;
    playSound(isWardrobe ? 'cabinet_open' : 'cabinet_close', soundMutedRef.current);
  }, [isWardrobe]);

  const inNormalRoom = uiMode === 'room' && toiletPhase === 'idle' && !anyModal;
  const isHungry = !isSleeping && inNormalRoom && needs.hunger < MOOD_AUDIO_CONFIG.tummyThreshold;
  const isDirty = !isSleeping && inNormalRoom && needs.cleanliness < MOOD_AUDIO_CONFIG.fliesThreshold;
  const isVeryDirty = isDirty && needs.cleanliness < MOOD_AUDIO_CONFIG.fliesStrongThreshold;

  // Gentle periodic snore while Freya sleeps in the Bedroom.
  useEffect(() => {
    if (!isSleeping || activeRoom !== 'bedroom' || effectiveSfxMuted) return;
    let timer = 0;
    const schedule = (first: boolean) => {
      const wait = first
        ? randBetween(1400, 2600)
        : randBetween(MOOD_AUDIO_CONFIG.snoreMinMs, MOOD_AUDIO_CONFIG.snoreMaxMs);
      timer = window.setTimeout(() => {
        if (!document.hidden) playSound('snore', soundMutedRef.current);
        schedule(false);
      }, wait);
    };
    schedule(true);
    return () => window.clearTimeout(timer);
  }, [isSleeping, activeRoom, effectiveSfxMuted]);

  // Hungry stomach rumble every ~18–26s when awake in normal room mode.
  useEffect(() => {
    if (!isHungry || effectiveSfxMuted) return;
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (!document.hidden) playSound('tummy_growl', soundMutedRef.current);
        schedule();
      }, randBetween(MOOD_AUDIO_CONFIG.tummyMinMs, MOOD_AUDIO_CONFIG.tummyMaxMs));
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [isHungry, effectiveSfxMuted]);

  // Periodic soft buzzing fly sound when dirty (<50%, slightly more frequent <30%).
  useEffect(() => {
    if (!isDirty || effectiveSfxMuted) return;
    let timer = 0;
    const schedule = (first: boolean) => {
      const minMs = isVeryDirty ? MOOD_AUDIO_CONFIG.fliesStrongMinMs : MOOD_AUDIO_CONFIG.fliesMinMs;
      const maxMs = isVeryDirty ? MOOD_AUDIO_CONFIG.fliesStrongMaxMs : MOOD_AUDIO_CONFIG.fliesMaxMs;
      timer = window.setTimeout(() => {
        if (!document.hidden) playSound('flies_buzz', soundMutedRef.current);
        schedule(false);
      }, first ? randBetween(2500, 4800) : randBetween(minMs, maxMs));
    };
    schedule(true);
    return () => window.clearTimeout(timer);
  }, [isDirty, isVeryDirty, effectiveSfxMuted]);
}

