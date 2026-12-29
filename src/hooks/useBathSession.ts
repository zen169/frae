import { useCallback, useRef, useState } from 'react';
import { BATHROOM_CONFIG, type SoapDef } from '../config/bathroomConfig';
import type { UiMode } from '../types/game';
import { playSound } from '../utils/sound';

export interface ActiveSoapDragRef {
  active: boolean;
  clientX: number;
  clientY: number;
  soap: SoapDef;
}

interface UseBathSessionParams {
  soundMuted: boolean;
  setUiMode: React.Dispatch<React.SetStateAction<UiMode>>;
  onFinishBath: (soapName: string) => void;
}

/**
 * Manages Bath Mode session refs & state: active colored soap bar, pointer drag ref,
 * sideways shower rail X ref, water-spray & being-soaped refs, dirt fade array, wiggle & wet-shake trigger.
 */
export function useBathSession({ soundMuted, setUiMode, onFinishBath }: UseBathSessionParams) {
  const [activeSoapId, setActiveSoapId] = useState<SoapDef['id']>(BATHROOM_CONFIG.soaps[0].id);
  const [sparkleTrigger, setSparkleTrigger] = useState(0);
  const [wetShakeTrigger, setWetShakeTrigger] = useState(0);
  const [hasToRinse, setHasToRinse] = useState(false);
  const [bathFinished, setBathFinished] = useState(false);
  const [sessionEpoch, setSessionEpoch] = useState(0);

  const soapDragRef = useRef<ActiveSoapDragRef | null>(null);
  const showerXLocalRef = useRef(0);
  const isSprayingRef = useRef(false);
  const isBeingSoapedRef = useRef(false);
  const isDraggingBathControlRef = useRef(false);
  const scrubWiggleRef = useRef(0);
  const dirtFadeRef = useRef<number[]>(BATHROOM_CONFIG.dirtSpots.map(() => 0));
  const rewardedEpochRef = useRef(-1);

  const soundMutedRef = useRef(soundMuted); soundMutedRef.current = soundMuted;
  const onFinishRef = useRef(onFinishBath); onFinishRef.current = onFinishBath;

  const activeSoap = BATHROOM_CONFIG.soaps.find((s) => s.id === activeSoapId) ?? BATHROOM_CONFIG.soaps[0];

  const resetBathState = useCallback(() => {
    soapDragRef.current = null;
    isSprayingRef.current = false;
    isBeingSoapedRef.current = false;
    isDraggingBathControlRef.current = false;
    showerXLocalRef.current = 0;
    scrubWiggleRef.current = 0;
    dirtFadeRef.current = BATHROOM_CONFIG.dirtSpots.map(() => 0);
    setHasToRinse(false);
    setBathFinished(false);
  }, []);

  const enterBath = useCallback(() => {
    resetBathState();
    setSessionEpoch((n) => n + 1);
    playSound('bubble', soundMutedRef.current);
    setUiMode('bath');
  }, [resetBathState, setUiMode]);

  const exitBath = useCallback(() => {
    resetBathState();
    playSound('tap', soundMutedRef.current);
    setUiMode('room');
  }, [resetBathState, setUiMode]);

  const selectSoap = useCallback((id: SoapDef['id']) => {
    setActiveSoapId(id);
    playSound('tap', soundMutedRef.current);
  }, []);

  const completeBathRinse = useCallback((soapName: string) => {
    if (rewardedEpochRef.current === sessionEpoch) return;
    rewardedEpochRef.current = sessionEpoch;
    setBathFinished(true);
    setHasToRinse(false);
    setSparkleTrigger((n) => n + 1);
    setWetShakeTrigger((n) => n + 1);
    onFinishRef.current(soapName);
  }, [sessionEpoch]);

  return {
    activeSoapId,
    activeSoap,
    sparkleTrigger,
    wetShakeTrigger,
    hasToRinse,
    setHasToRinse,
    bathFinished,
    sessionEpoch,
    soapDragRef,
    showerXLocalRef,
    isSprayingRef,
    isBeingSoapedRef,
    isDraggingBathControlRef,
    scrubWiggleRef,
    dirtFadeRef,
    enterBath,
    exitBath,
    selectSoap,
    completeBathRinse,
    resetBathState
  };
}
