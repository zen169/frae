import { useCallback, useEffect, useRef, useState } from 'react';
import { BATHROOM_CONFIG } from '../config/bathroomConfig';
import type { ActiveRoom, ToiletPhase } from '../types/game';
import { playSound } from '../utils/sound';

interface UseToiletSequenceParams {
  activeRoom: ActiveRoom;
  soundMuted: boolean;
  onComplete: () => void;
}

/**
 * Interactive recessed-in-wall Toilet sequence state machine:
 * `idle` -> `entering` (cut camera, Freya drops onto toilet seat in recessed nook)
 * -> `privacy` (flush door swings smoothly closed — zero wobble/shake; water trickle then flush SFX)
 * -> `exiting` (door swings open, reward trigger, Freya & camera return to bath mat) -> `idle`.
 */
export function useToiletSequence({ activeRoom, soundMuted, onComplete }: UseToiletSequenceParams) {
  const [toiletPhase, setToiletPhase] = useState<ToiletPhase>('idle');
  const timersRef = useRef<number[]>([]);
  const soundMutedRef = useRef(soundMuted); soundMutedRef.current = soundMuted;
  const onCompleteRef = useRef(onComplete); onCompleteRef.current = onComplete;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const cancelToiletSequence = useCallback(() => {
    clearTimers();
    setToiletPhase('idle');
  }, [clearTimers]);

  useEffect(() => clearTimers, [clearTimers]);
  useEffect(() => {
    if (activeRoom !== 'toilet') cancelToiletSequence();
  }, [activeRoom, cancelToiletSequence]);

  const startToiletSequence = useCallback(() => {
    if (toiletPhase !== 'idle') return;
    clearTimers();
    const ts = BATHROOM_CONFIG.toiletSequence;
    playSound('tap', soundMutedRef.current);
    setToiletPhase('entering');

    timersRef.current.push(
      window.setTimeout(() => {
        setToiletPhase('privacy');
      }, ts.enterMs)
    );
    timersRef.current.push(
      window.setTimeout(() => {
        playSound('potty_water', soundMutedRef.current);
      }, ts.enterMs + ts.pottyWaterAtMs)
    );
    timersRef.current.push(
      window.setTimeout(() => {
        playSound('toilet', soundMutedRef.current);
      }, ts.enterMs + ts.flushAtMs)
    );
    timersRef.current.push(
      window.setTimeout(() => {
        setToiletPhase('exiting');
        onCompleteRef.current();
      }, ts.enterMs + ts.privacyMs)
    );
    timersRef.current.push(
      window.setTimeout(() => {
        setToiletPhase('idle');
      }, ts.enterMs + ts.privacyMs + ts.exitMs)
    );
  }, [clearTimers, toiletPhase]);

  return {
    toiletPhase,
    isBoothBusy: toiletPhase !== 'idle',
    startToiletSequence,
    cancelToiletSequence
  };
}

