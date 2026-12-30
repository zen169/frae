import { useEffect, useRef } from 'react';
import { MOOD_AUDIO_CONFIG } from '../config/soundConfig';
import type { PetNeeds, ToiletPhase, UiMode } from '../types/game';
import { playSound, syncBgm } from '../utils/sound';

interface UseMoodAudioParams {
  bgmMuted: boolean;
  hasSpotifyRadio: boolean;
  soundMuted: boolean;
  isSleeping: boolean;
  isWardrobe: boolean;
  uiMode: UiMode;
  toiletPhase: ToiletPhase;
  anyModal: boolean;
  needs: PetNeeds;
}

const randBetween = (minMs: number, maxMs: number) => minMs + Math.random() * (maxMs - minMs);

/**
 * Coordinates cozy BGM loop/ducking, Wardrobe cabinet open/close cues,
 * sleeping snores, hungry tummy growls, and dirty buzzing fly audio.
 */
export function useMoodAudio({
  bgmMuted, hasSpotifyRadio, soundMuted, isSleeping, isWardrobe, uiMode, toiletPhase, anyModal, needs
}: UseMoodAudioParams): void {
  const prevWardrobeRef = useRef(isWardrobe);
  const soundMutedRef = useRef(soundMuted);
  soundMutedRef.current = soundMuted;

  // Pause/fade out built-in cozy BGM automatically while Spotify Radio is active.
  useEffect(() => {
    syncBgm(bgmMuted || hasSpotifyRadio, isSleeping);
  }, [bgmMuted, hasSpotifyRadio, isSleeping]);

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

  // Gentle periodic snore while Freya sleeps.
  useEffect(() => {
    if (!isSleeping || soundMuted) return;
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
  }, [isSleeping, soundMuted]);

  // Hungry stomach rumble every ~18–26s when awake in normal room mode.
  useEffect(() => {
    if (!isHungry || soundMuted) return;
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (!document.hidden) playSound('tummy_growl', soundMutedRef.current);
        schedule();
      }, randBetween(MOOD_AUDIO_CONFIG.tummyMinMs, MOOD_AUDIO_CONFIG.tummyMaxMs));
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [isHungry, soundMuted]);

  // Periodic soft buzzing fly sound when dirty (<50%, slightly more frequent <30%).
  useEffect(() => {
    if (!isDirty || soundMuted) return;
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
  }, [isDirty, isVeryDirty, soundMuted]);
}

