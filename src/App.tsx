import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionBar } from './components/hud/ActionBar';
import { ParticleLayer } from './components/hud/ParticleLayer';
import { TopHud } from './components/hud/TopHud';
import { PetCanvas } from './components/pet/PetCanvas';
import { RoomBackdrop } from './components/room/RoomBackdrop';
import { GAME_CONFIG } from './config/gameConfig';
import { THEME_CONFIG } from './config/themeConfig';
import { useGameState } from './hooks/useGameState';
import type { ActionBarItem, ParticleItem, TouchPart } from './types/game';
import { playSound, unlockAudio } from './utils/sound';

export function App() {
  const { state, xpProgress, rewardTouch, toggleMute } = useGameState();
  const [particles, setParticles] = useState<ParticleItem[]>([]);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [usingCustomGlb, setUsingCustomGlb] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const frameRef = useRef<HTMLDivElement>(null);
  const exportFnRef = useRef<(() => Promise<void>) | null>(null);
  const idCounterRef = useRef(1);
  const toastTimerRef = useRef<number | null>(null);

  // Unlock Web Audio on first gesture (iPhone Safari friendly).
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  const showToast = useCallback((text: string) => {
    const id = idCounterRef.current++;
    setToast({ id, text });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), GAME_CONFIG.toastDurationMs);
  }, []);

  const spawnParticles = useCallback((part: TouchPart, clientX: number, clientY: number) => {
    const cfg = GAME_CONFIG.touchRewards[part];
    const rect = frameRef.current?.getBoundingClientRect();
    const xPct = rect ? Math.max(10, Math.min(90, ((clientX - rect.left) / rect.width) * 100)) : 50;
    const yPct = rect ? Math.max(18, Math.min(78, ((clientY - rect.top) / rect.height) * 100)) : 48;

    const batch: ParticleItem[] = Array.from({ length: cfg.particleCount }, (_, idx) => {
      const id = idCounterRef.current++;
      return {
        id,
        emoji: cfg.particleEmojis[idx % cfg.particleEmojis.length],
        color: cfg.particleColor,
        xPct: xPct + (Math.random() - 0.5) * 14,
        yPct: yPct + (Math.random() - 0.5) * 8,
        driftX: (Math.random() - 0.5) * 64,
        sizePx: 20 + Math.round(Math.random() * 10),
        durationMs: 780 + Math.round(Math.random() * 280),
        delayMs: idx * 45
      };
    });

    setParticles((prev) => [...prev, ...batch].slice(-GAME_CONFIG.maxActiveParticles));
    window.setTimeout(() => {
      const ids = new Set(batch.map((b) => b.id));
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 1250);
  }, []);

  const handleTouchPart = useCallback(
    (part: TouchPart, clientX: number, clientY: number) => {
      const cfg = GAME_CONFIG.touchRewards[part];
      const result = rewardTouch(part);
      playSound(cfg.sound, state.soundMuted);
      spawnParticles(part, clientX, clientY);
      const base = GAME_CONFIG.touchToasts[part];
      showToast(
        result.leveledUp
          ? `Level ${result.newLevel}! +${result.coinsEarned} coins`
          : `${base} +${result.coinsEarned} coins`
      );
    },
    [rewardTouch, showToast, spawnParticles, state.soundMuted]
  );

  const handleSelectAction = useCallback(
    (item: ActionBarItem) => {
      playSound('tap', state.soundMuted);
      showToast(item.hint);
    },
    [showToast, state.soundMuted]
  );

  const handleExportReady = useCallback((fn: () => Promise<void>) => {
    exportFnRef.current = fn;
  }, []);

  const handleExportGlb = useCallback(async () => {
    if (!exportFnRef.current || isExporting) return;
    playSound('tap', state.soundMuted);
    setIsExporting(true);
    try {
      await exportFnRef.current();
      showToast('Downloaded freya-template.glb');
    } catch {
      showToast('Export failed — please try again');
    } finally {
      setIsExporting(false);
    }
  }, [isExporting, showToast, state.soundMuted]);

  const handleToggleMute = useCallback(() => {
    if (state.soundMuted) playSound('tap', false);
    toggleMute();
  }, [state.soundMuted, toggleMute]);

  const df = THEME_CONFIG.desktopFrame;
  const hud = THEME_CONFIG.hud;

  return (
    <div
      className="flex h-[100dvh] w-full items-center justify-center sm:p-4"
      style={{ background: `linear-gradient(180deg, ${df.outerBgTop}, ${df.outerBgBottom})` }}
    >
      <main
        ref={frameRef}
        className="relative h-full w-full overflow-hidden sm:h-[min(860px,calc(100dvh-2rem))] sm:max-w-[430px] sm:rounded-[38px] sm:border-[6px]"
        style={{
          borderColor: df.frameBorder,
          boxShadow: `0 24px 60px ${df.frameShadow}`
        }}
      >
        <RoomBackdrop />
        <PetCanvas
          onCustomModelStatus={setUsingCustomGlb}
          onExportReady={handleExportReady}
          onTouchPart={handleTouchPart}
        />
        <ParticleLayer particles={particles} />

        {toast && (
          <div
            key={toast.id}
            className="toast-pop pointer-events-none absolute left-1/2 top-[128px] z-30 whitespace-nowrap rounded-full border px-3.5 py-1 text-xs font-extrabold shadow-md backdrop-blur-md"
            style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textPrimary }}
          >
            {toast.text}
          </div>
        )}

        <TopHud
          level={state.level}
          xpProgress={xpProgress}
          coins={state.coins}
          soundMuted={state.soundMuted}
          isExporting={isExporting}
          usingCustomGlb={usingCustomGlb}
          onToggleMute={handleToggleMute}
          onExportGlb={handleExportGlb}
        />
        <ActionBar onSelectAction={handleSelectAction} />
      </main>
    </div>
  );
}

export default App;

