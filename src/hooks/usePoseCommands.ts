import { useCallback, useEffect, useRef, useState } from 'react';
import { FREYA_POSES_CONFIG } from '../config/freyaPosesConfig';
import type { FreyaPose, PoseCommand } from '../types/game';
import { playSound } from '../utils/sound';

interface UsePoseCommandsParams {
  soundMuted: boolean;
  showToast: (text: string) => void;
  spawnEmojis: (emojis: string[], color: string, count: number) => void;
}

/**
 * Manages Chat Bubble `commandedPose` state and the celebratory `Happy / Spin` trick trigger.
 */
export function usePoseCommands({ soundMuted, showToast, spawnEmojis }: UsePoseCommandsParams) {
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
      spawnEmojis(['\u2728', '\uD83D\uDC9B', '\uD83D\uDC3E'], '#F6C278', 5);
      showToast(meta?.toast ?? 'Yay! Good girl, Freya!');
      return;
    }
    setCommandedPose(cmd);
    playSound(cmd === 'sleep' ? 'affection' : 'bark', soundMuted);
    if (cmd !== 'sleep') scheduleWag(soundMuted, 190);
    spawnEmojis(cmd === 'sleep' ? ['\uD83D\uDCA4', '\u2728'] : ['\uD83D\uDC3E', '\u2728'], cmd === 'sleep' ? '#B7A9F0' : '#F6C278', cmd === 'sleep' ? 2 : 3);
    showToast(meta?.toast ?? `Freya: ${cmd}`);
  }, [scheduleWag, showToast, soundMuted, spawnEmojis]);

  const clearSleepCommand = useCallback(() => {
    setCommandedPose((prev) => (prev === 'sleep' ? null : prev));
  }, []);

  const clearPoseCommand = useCallback(() => {
    setCommandedPose(null);
  }, []);

  return { commandedPose, spinTrigger, handlePoseCommand, clearSleepCommand, clearPoseCommand };
}
