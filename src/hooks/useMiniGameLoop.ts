import { useCallback, useEffect, useRef, useState } from 'react';
import { MINIGAME_CONFIG } from '../config/minigameConfig';
import type { MiniGameItemConfig } from '../types/game';
import { playSound } from '../utils/sound';

export interface FallingItem { id: number; cfg: MiniGameItemConfig; xPct: number; yPct: number; speedPct: number }
export interface PopupText { id: number; text: string; xPct: number; yPct: number; isBad: boolean; ttl: number }

function pickRandomItem(): MiniGameItemConfig {
  const pool = MINIGAME_CONFIG.items;
  const total = pool.reduce((sum, it) => sum + it.weight, 0);
  let roll = Math.random() * total;
  for (const it of pool) {
    roll -= it.weight;
    if (roll <= 0) return it;
  }
  return pool[0];
}

export function useMiniGameLoop(
  soundMuted: boolean,
  onComplete: (score: number, coinsEarned: number, xpEarned: number) => { isNewBest: boolean; xpEarned: number }
) {
  const cfg = MINIGAME_CONFIG;
  const catcherXRef = useRef(50);
  const itemsRef = useRef<FallingItem[]>([]);
  const popupsRef = useRef<PopupText[]>([]);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const timeLeftRef = useRef<number>(cfg.durationSeconds);
  const nextSpawnRef = useRef(260);
  const idRef = useRef(1);
  const keysRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const finishedRef = useRef(false);
  const mutedRef = useRef(soundMuted);
  mutedRef.current = soundMuted;

  const [paused, setPaused] = useState(false);
  const [bump, setBump] = useState<'idle' | 'happy' | 'oops'>('idle');
  const [snap, setSnap] = useState({
    catcherX: 50, score: 0, combo: 0, timeLeft: cfg.durationSeconds as number,
    items: [] as FallingItem[], popups: [] as PopupText[]
  });
  const [result, setResult] = useState<{ score: number; coins: number; xp: number; isNewBest: boolean } | null>(null);

  const triggerBump = useCallback((kind: 'happy' | 'oops') => {
    setBump(kind);
    window.setTimeout(() => setBump('idle'), 190);
  }, []);

  const resetRound = useCallback(() => {
    catcherXRef.current = 50;
    itemsRef.current = [];
    popupsRef.current = [];
    scoreRef.current = 0;
    comboRef.current = 0;
    timeLeftRef.current = cfg.durationSeconds;
    nextSpawnRef.current = 240;
    finishedRef.current = false;
    setPaused(false);
    setResult(null);
    setSnap({ catcherX: 50, score: 0, combo: 0, timeLeft: cfg.durationSeconds, items: [], popups: [] });
  }, [cfg.durationSeconds]);

  const setCatcherPct = useCallback((pct: number) => {
    if (paused || result) return;
    const halfW = cfg.catcherWidthPct / 2;
    catcherXRef.current = Math.max(halfW, Math.min(100 - halfW, pct));
  }, [cfg.catcherWidthPct, paused, result]);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => { window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); };
  }, []);

  useEffect(() => {
    if (paused || result) return;
    let rafId = 0;
    let lastTs = performance.now();
    const halfW = cfg.catcherWidthPct / 2;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      timeLeftRef.current = Math.max(0, timeLeftRef.current - dt);
      const progress = 1 - timeLeftRef.current / cfg.durationSeconds;

      const dir = (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0);
      if (dir !== 0) {
        catcherXRef.current = Math.max(halfW, Math.min(100 - halfW, catcherXRef.current + dir * cfg.keyboardSpeedPctPerSec * dt));
      }

      nextSpawnRef.current -= dt * 1000;
      if (nextSpawnRef.current <= 0) {
        const speedBase = cfg.fallSpeedMinPct + Math.random() * (cfg.fallSpeedMaxPct - cfg.fallSpeedMinPct);
        itemsRef.current.push({
          id: idRef.current++, cfg: pickRandomItem(),
          xPct: 10 + Math.random() * 80, yPct: -8,
          speedPct: speedBase * (1 + progress * cfg.speedRampFactor)
        });
        nextSpawnRef.current = cfg.spawnIntervalStartMs - (cfg.spawnIntervalStartMs - cfg.spawnIntervalEndMs) * progress;
      }

      const kept: FallingItem[] = [];
      for (const it of itemsRef.current) {
        it.yPct += it.speedPct * dt;
        const inY = it.yPct >= cfg.catcherYHitMinPct && it.yPct <= cfg.catcherYHitMaxPct;
        const inX = Math.abs(it.xPct - catcherXRef.current) <= halfW + 5;
        if (inY && inX) {
          if (it.cfg.isHazard) {
            comboRef.current = 0;
            scoreRef.current = Math.max(0, scoreRef.current + it.cfg.points);
            playSound('hazard', mutedRef.current);
            triggerBump('oops');
            popupsRef.current.push({ id: idRef.current++, text: `Oops! ${it.cfg.points}`, xPct: it.xPct, yPct: it.yPct - 4, isBad: true, ttl: 0.65 });
          } else {
            const bonus = Math.min(cfg.maxComboBonus, comboRef.current * cfg.comboStepPoints);
            const delta = it.cfg.points + bonus;
            comboRef.current += 1;
            scoreRef.current += delta;
            playSound('catch', mutedRef.current);
            triggerBump('happy');
            const label = comboRef.current >= 3 ? `+${delta} (${comboRef.current}x)` : `+${delta}`;
            popupsRef.current.push({ id: idRef.current++, text: label, xPct: it.xPct, yPct: it.yPct - 4, isBad: false, ttl: 0.65 });
          }
        } else if (it.yPct < 108) kept.push(it);
      }
      itemsRef.current = kept;
      popupsRef.current = popupsRef.current.map((p) => ({ ...p, yPct: p.yPct - 18 * dt, ttl: p.ttl - dt })).filter((p) => p.ttl > 0);

      setSnap({
        catcherX: catcherXRef.current, score: scoreRef.current, combo: comboRef.current,
        timeLeft: timeLeftRef.current, items: [...itemsRef.current], popups: [...popupsRef.current]
      });

      if (timeLeftRef.current <= 0 && !finishedRef.current) {
        finishedRef.current = true;
        playSound('gameOver', mutedRef.current);
        const s = scoreRef.current;
        const coins = Math.max(cfg.minCoins, Math.round(s / cfg.pointsPerCoin));
        const xp = cfg.baseXpReward + Math.round((s / 100) * cfg.xpPerHundredPoints);
        const { isNewBest, xpEarned } = onComplete(s, coins, xp);
        setResult({ score: s, coins, xp: xpEarned, isNewBest });
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, result, cfg, onComplete, triggerBump]);

  return { paused, setPaused, bump, snap, result, resetRound, setCatcherPct };
}

