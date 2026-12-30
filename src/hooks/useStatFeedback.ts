import { useCallback, useEffect, useRef, useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import type { ActiveRoom, PetNeeds, SyncStatus } from '../types/game';

export type RoomBooleanMap = Record<ActiveRoom, boolean>;
export type RoomNumberMap = Record<ActiveRoom, number>;

const ROOM_KEYS: readonly ActiveRoom[] = ['house', 'kitchen', 'toilet', 'bedroom'];
const ROOM_NEED_MAP: Record<ActiveRoom, 'happiness' | 'hunger' | 'hygiene' | 'energy'> = {
  house: 'happiness', kitchen: 'hunger', toilet: 'hygiene', bedroom: 'energy'
};
const ALL_FALSE: RoomBooleanMap = { house: false, kitchen: false, toilet: false, bedroom: false };
const ALL_TRUE: RoomBooleanMap = { house: true, kitchen: true, toilet: true, bedroom: true };
const clampPct = (v: number): number => Math.max(0, Math.min(100, Math.round(v)));

const readRoomPercents = (n: PetNeeds): RoomNumberMap => ({
  house: clampPct(n[ROOM_NEED_MAP.house]),
  kitchen: clampPct(n[ROOM_NEED_MAP.kitchen]),
  toilet: clampPct(n[ROOM_NEED_MAP.toilet]),
  bedroom: clampPct(n[ROOM_NEED_MAP.bedroom])
});

function computeStepDelayMs(delta: number): number {
  const { countUpStepMs, countUpMinStepMs, countUpMaxDurationMs } = GAME_CONFIG.statFeedback;
  if (delta <= 1) return countUpStepMs;
  return Math.max(countUpMinStepMs, Math.min(countUpStepMs, Math.floor(countUpMaxDurationMs / delta)));
}

function clearMap(map: Partial<Record<ActiveRoom, number>>, room?: ActiveRoom) {
  for (const k of room ? [room] : ROOM_KEYS) {
    const id = map[k];
    if (id !== undefined) { window.clearTimeout(id); delete map[k]; }
  }
}

/**
 * Tracks the 4 room-linked stats for live 1%-per-step count-up, glitter bursts,
 * post-gain percentage reveals, and smart room-tap percentage reveal rules.
 */
export function useStatFeedback(needs: PetNeeds, syncStatus: SyncStatus = 'local') {
  const cfg = GAME_CONFIG.statFeedback;
  const [displayPercent, setDisplayPercent] = useState<RoomNumberMap>(() => readRoomPercents(needs));
  const [isGlittering, setIsGlittering] = useState<RoomBooleanMap>(ALL_FALSE);
  const [gainVisible, setGainVisible] = useState<RoomBooleanMap>(ALL_FALSE);
  const [tapVisible, setTapVisible] = useState<RoomBooleanMap>(ALL_FALSE);

  const prevRoundedRef = useRef<RoomNumberMap>(readRoomPercents(needs));
  const targetRef = useRef<RoomNumberMap>(readRoomPercents(needs));
  const displayRef = useRef<RoomNumberMap>(readRoomPercents(needs));
  const tapVisibleRef = useRef<RoomBooleanMap>(ALL_FALSE);
  const hydratedLiveRef = useRef(syncStatus === 'live');
  const prevSyncStatusRef = useRef<SyncStatus>(syncStatus);

  const countTimersRef = useRef<Partial<Record<ActiveRoom, number>>>({});
  const glitterTimersRef = useRef<Partial<Record<ActiveRoom, number>>>({});
  const gainTimersRef = useRef<Partial<Record<ActiveRoom, number>>>({});
  const tapTimerRef = useRef<number | null>(null);

  const clearTapTimer = () => {
    if (tapTimerRef.current !== null) { window.clearTimeout(tapTimerRef.current); tapTimerRef.current = null; }
  };

  useEffect(() => () => {
    clearMap(countTimersRef.current);
    clearMap(glitterTimersRef.current);
    clearMap(gainTimersRef.current);
    clearTapTimer();
  }, []);

  const scheduleGainClear = useCallback((room: ActiveRoom) => {
    clearMap(glitterTimersRef.current, room);
    clearMap(gainTimersRef.current, room);
    glitterTimersRef.current[room] = window.setTimeout(() => {
      delete glitterTimersRef.current[room];
      setIsGlittering((prev) => (prev[room] ? { ...prev, [room]: false } : prev));
    }, cfg.glitterDurationMs);
    gainTimersRef.current[room] = window.setTimeout(() => {
      delete gainTimersRef.current[room];
      setGainVisible((prev) => (prev[room] ? { ...prev, [room]: false } : prev));
    }, cfg.percentHoldAfterGainMs);
  }, [cfg.glitterDurationMs, cfg.percentHoldAfterGainMs]);

  const scheduleNextStep = useCallback((room: ActiveRoom) => {
    clearMap(countTimersRef.current, room);
    const remaining = targetRef.current[room] - displayRef.current[room];
    if (remaining <= 0) { scheduleGainClear(room); return; }
    countTimersRef.current[room] = window.setTimeout(() => {
      delete countTimersRef.current[room];
      const next = Math.min(targetRef.current[room], displayRef.current[room] + 1);
      displayRef.current[room] = next;
      setDisplayPercent((prev) => (prev[room] === next ? prev : { ...prev, [room]: next }));
      if (next < targetRef.current[room]) scheduleNextStep(room);
      else scheduleGainClear(room);
    }, computeStepDelayMs(remaining));
  }, [scheduleGainClear]);

  useEffect(() => {
    const nextMap = readRoomPercents(needs);
    const isInitialLiveHydration =
      !hydratedLiveRef.current && prevSyncStatusRef.current !== 'live' && syncStatus === 'live';
    prevSyncStatusRef.current = syncStatus;

    // Skip fake glitter when Firestore hydrates the initial remote snapshot.
    if (isInitialLiveHydration) {
      hydratedLiveRef.current = true;
      clearMap(countTimersRef.current);
      clearMap(glitterTimersRef.current);
      clearMap(gainTimersRef.current);
      prevRoundedRef.current = nextMap;
      targetRef.current = nextMap;
      displayRef.current = nextMap;
      setDisplayPercent(nextMap);
      setIsGlittering(ALL_FALSE);
      setGainVisible(ALL_FALSE);
      return;
    }

    for (const room of ROOM_KEYS) {
      const prev = prevRoundedRef.current[room];
      const next = nextMap[room];
      if (next === prev) continue;
      prevRoundedRef.current[room] = next;
      targetRef.current[room] = next;
      if (next > prev) {
        clearMap(glitterTimersRef.current, room);
        clearMap(gainTimersRef.current, room);
        setIsGlittering((cur) => (cur[room] ? cur : { ...cur, [room]: true }));
        setGainVisible((cur) => (cur[room] ? cur : { ...cur, [room]: true }));
        scheduleNextStep(room);
      } else if (next < displayRef.current[room]) {
        clearMap(countTimersRef.current, room);
        displayRef.current[room] = next;
        setDisplayPercent((cur) => (cur[room] === next ? cur : { ...cur, [room]: next }));
        if (glitterTimersRef.current[room] === undefined) {
          setIsGlittering((cur) => (cur[room] ? { ...cur, [room]: false } : cur));
        }
      }
    }
  }, [needs, syncStatus, scheduleNextStep]);

  const setTapState = useCallback((next: RoomBooleanMap, hideAfterMs?: number) => {
    clearTapTimer();
    tapVisibleRef.current = next;
    setTapVisible(next);
    if (hideAfterMs !== undefined) {
      tapTimerRef.current = window.setTimeout(() => {
        tapTimerRef.current = null;
        tapVisibleRef.current = ALL_FALSE;
        setTapVisible(ALL_FALSE);
      }, hideAfterMs);
    }
  }, []);

  const notifyRoomTap = useCallback((room: ActiveRoom, isAlreadyActive: boolean) => {
    if (!isAlreadyActive) {
      setTapState({ ...ALL_FALSE, [room]: true }, cfg.percentShowDurationMs);
      return;
    }
    const allShown = ROOM_KEYS.every((k) => tapVisibleRef.current[k]);
    setTapState(allShown ? ALL_FALSE : ALL_TRUE, allShown ? undefined : cfg.allPercentShowDurationMs);
  }, [cfg.allPercentShowDurationMs, cfg.percentShowDurationMs, setTapState]);

  const showPercent: RoomBooleanMap = {
    house: tapVisible.house || gainVisible.house,
    kitchen: tapVisible.kitchen || gainVisible.kitchen,
    toilet: tapVisible.toilet || gainVisible.toilet,
    bedroom: tapVisible.bedroom || gainVisible.bedroom
  };

  return { displayPercent, isGlittering, showPercent, notifyRoomTap };
}
