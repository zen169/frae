import { useCallback, useEffect, useRef, useState } from 'react';
import { FREYA_POSES_CONFIG } from '../config/freyaPosesConfig';
import type { FreyaPose, PoseCommand } from '../types/game';
import { GAME_ICONS } from '../utils/iconRegistry';
import { playSound } from '../utils/sound';

interface UsePoseCommandsParams {
  soundMuted: boolean;
  showToast: (text: string) => void;
  spawnParticles: (icons: string[], color: string, count: number) => void;
}

/**
 * Manages Chat Bubble `commandedPose` state and the celebratory `Happy / Spin` trick trigger.
 */
export function usePoseCommands({ soundMuted, showToast, spawnParticles }: UsePoseCommandsParams) {
  const [commandedPose, setCommandedPose] = useState<FreyaPose | null>(null);
  const [spinTrigger, setSpinTrigger] = useState(0);
  const wagTimerRef = useRef<number | null>(null);

  useEffect(() => () => { if (wagTimerRef.current !== null) window.clearTimeout(wagTimerRef.current); }, []);

  const scheduleWag = useCallback((muted: boolean, delayMs: number) => {
    if (wagTimerRef.current !== null) window.clearTimeout(wagTimerRef.current);
    wagTimerRef.current = window.setTimeout(() => {
      wagTimerRef.current = null;
      playSound('wag', muted);
    }, delayMs);
  }, []);

  const handlePoseCommand = useCallback((cmd: PoseCommand) => {
    const meta = FREYA_POSES_CONFIG.poseCommands.find((o) => o.id === cmd);
    if (cmd === 'auto') {
      setCommandedPose(null);
      playSound('tap', soundMuted);
      showToast(meta?.toast ?? 'Auto pose cycling on');
      return;
    }
    if (cmd === 'happy') {
      setSpinTrigger((n) => n + 1);
      playSound('bark', soundMuted);
      scheduleWag(soundMuted, 180);
      spawnParticles([GAME_ICONS.sparkle, GAME_ICONS.heart, GAME_ICONS.paw], '#F6C278', 5);
      showToast(meta?.toast ?? 'Yay! Good girl, Freya!');
      return;
    }
    setCommandedPose(cmd);
    playSound(cmd === 'sleep' ? 'affection' : 'bark', soundMuted);
    if (cmd !== 'sleep') scheduleWag(soundMuted, 190);
    spawnParticles(
      cmd === 'sleep' ? [GAME_ICONS.sleepZzz, GAME_ICONS.sparkle] : [GAME_ICONS.paw, GAME_ICONS.sparkle],
      cmd === 'sleep' ? '#B7A9F0' : '#F6C278',
      cmd === 'sleep' ? 2 : 3
    );
    showToast(meta?.toast ?? `Freya: ${cmd}`);
  }, [scheduleWag, showToast, soundMuted, spawnParticles]);

  const clearSleepCommand = useCallback(() => {
    setCommandedPose((prev) => (prev === 'sleep' ? null : prev));
  }, []);

  const clearPoseCommand = useCallback(() => {
    setCommandedPose(null);
  }, []);

  return { commandedPose, spinTrigger, handlePoseCommand, clearSleepCommand, clearPoseCommand };
}
