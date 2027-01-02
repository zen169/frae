import { useCallback, useRef, useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import type { BubbleItem, ParticleItem } from '../types/game';

/** Manages transient room feedback: toasts, custom vector particle bursts, and bath soap bubbles. */
export function useRoomEffects(frameRef: React.RefObject<HTMLDivElement>) {
  const [particles, setParticles] = useState<ParticleItem[]>([]);
  const [bubbles, setBubbles] = useState<BubbleItem[]>([]);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const idRef = useRef(1);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string) => {
    setToast({ id: idRef.current++, text });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), GAME_CONFIG.toastDurationMs);
  }, []);

  const spawnParticles = useCallback(
    (icons: string[], color: string, count: number, clientX?: number, clientY?: number) => {
      const rect = frameRef.current?.getBoundingClientRect();
      const xPct = rect && clientX !== undefined ? Math.max(8, Math.min(92, ((clientX - rect.left) / rect.width) * 100)) : 50;
      const yPct = rect && clientY !== undefined ? Math.max(12, Math.min(82, ((clientY - rect.top) / rect.height) * 100)) : 46;
      const jx = count === 1 && clientX !== undefined ? 4 : 16;
      const jy = count === 1 && clientY !== undefined ? 3 : 8;
      const batch: ParticleItem[] = Array.from({ length: count }, (_, idx) => ({
        id: idRef.current++,
        iconPath: icons[idx % icons.length],
        color,
        xPct: xPct + (Math.random() - 0.5) * jx,
        yPct: yPct + (Math.random() - 0.5) * jy,
        driftX: count === 1 && clientX !== undefined ? 18 + Math.random() * 18 : (Math.random() - 0.5) * 64,
        sizePx: 22 + Math.round(Math.random() * 10),
        durationMs: 780 + Math.round(Math.random() * 280),
        delayMs: idx * 45
      }));
      setParticles((prev) => [...prev, ...batch].slice(-GAME_CONFIG.maxActiveParticles));
      window.setTimeout(() => {
        const ids = new Set(batch.map((b) => b.id));
        setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 1250);
    },
    [frameRef]
  );

  const spawnBathBubbles = useCallback(() => {
    const batch: BubbleItem[] = Array.from({ length: 6 }, () => ({
      id: idRef.current++,
      xPct: 22 + Math.random() * 56,
      yPct: 30 + Math.random() * 36,
      sizePx: 38 + Math.round(Math.random() * 18)
    }));
    setBubbles(batch);
  }, []);

  const clearBubbles = useCallback(() => setBubbles([]), []);

  const removeBubble = useCallback((id: number, onEmpty: () => void) => {
    setBubbles((prev) => {
      const next = prev.filter((b) => b.id !== id);
      if (next.length === 0) window.setTimeout(onEmpty, 350);
      return next;
    });
  }, []);

  return { particles, bubbles, toast, showToast, spawnParticles, spawnBathBubbles, clearBubbles, removeBubble };
}
