import { useCallback, useEffect, useRef, useState } from 'react';
import { FREYA_POSES_CONFIG } from '../config/freyaPosesConfig';
import type { FreyaPose, PoseCommand } from '../types/game';
import { GAME_ICONS } from '../utils/iconRegistry';
import { playSound } from '../utils/sound';

interface UsePoseCommandsParams {
  soundMuted: boolean;
  showToast: (text: string) => void;
  spawnParticles: (icons: string[], color: string, count: number, clientX?: number, clientY?: number) => void;
  headScreenPosRef?: React.MutableRefObject<{ x: number; y: number; valid: boolean }>;
  frameRef?: React.RefObject<HTMLDivElement>;
}

/**
 * Manages Chat Bubble `commandedPose` state and the celebratory `Happy / Spin` trick trigger.
 */
export function usePoseCommands({ soundMuted, showToast, spawnParticles, headScreenPosRef, frameRef }: UsePoseCommandsParams) {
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
      spawnParticles([GAME_ICONS.sparkle, GAME_ICONS.star], '#F6C278', 4);
      showToast(meta?.toast ?? 'Yay! Good girl, Freya!');
      return;
    }
    setCommandedPose(cmd);
    playSound(cmd === 'sleep' ? 'affection' : 'bark', soundMuted);
    if (cmd !== 'sleep') scheduleWag(soundMuted, 190);
    if (cmd === 'sleep') {
      const hp = headScreenPosRef?.current, rect = frameRef?.current?.getBoundingClientRect();
      const cx = hp?.valid && rect ? rect.left + hp.x * rect.width : undefined;
      const cy = hp?.valid && rect ? rect.top + hp.y * rect.height : undefined;
      spawnParticles([GAME_ICONS.sleepZzz], '#B7A9F0', 1, cx, cy);
    }
    showToast(meta?.toast ?? `Freya: ${cmd}`);
  }, [frameRef, headScreenPosRef, scheduleWag, showToast, soundMuted, spawnParticles]);

  const clearSleepCommand = useCallback(() => {
    setCommandedPose((prev) => (prev === 'sleep' ? null : prev));
  }, []);

  const clearPoseCommand = useCallback(() => {
    setCommandedPose(null);
  }, []);

  return { commandedPose, spinTrigger, handlePoseCommand, clearSleepCommand, clearPoseCommand };
}
