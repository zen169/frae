import { SOUND_FILES } from '../config/soundConfig';
import type { SoundKind } from '../types/game';
import { getAudioContext, playAudioBuffer, unlockAudioEngine, updateBgmState } from './audioBuffers';

/** Unlock Web Audio + preload buffers + begin BGM loop on first user gesture (iOS Safari safe). */
export function unlockAudio(): void {
  unlockAudioEngine();
}

/** Keep background music mute & sleep-ducking volume synchronized. */
export function syncBgm(muted: boolean, isSleeping: boolean): void {
  updateBgmState(muted, isSleeping);
}

function tone(ctx: AudioContext, type: OscillatorType, f0: number, f1: number, t0: number, dur: number, peak: number): void {
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.025, dur * 0.25));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noiseBurst(ctx: AudioContext, t0: number, dur: number, f0: number, f1: number, q: number, peak: number): void {
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t0);
  if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.05, dur * 0.25));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f); f.connect(g); g.connect(ctx.destination);
  src.start(t0); src.stop(t0 + dur + 0.02);
}

/** Play real preloaded MP3 cue if available, otherwise crisp synthesized Web Audio fallback. */
export function playSound(kind: SoundKind, muted: boolean): void {
  if (muted) return;
  const entry = SOUND_FILES[kind];
  if (entry && playAudioBuffer(entry.file, entry.volume, entry.rateJitter)) return;

  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  const now = ctx.currentTime;

  switch (kind) {
    case 'yip': case 'bark':
      tone(ctx, 'triangle', 520, 880, now, 0.13, 0.14);
      tone(ctx, 'sine', 784, 1046, now + 0.075, 0.16, 0.09);
      break;
    case 'boop':
      tone(ctx, 'sine', 640, 290, now, 0.09, 0.15);
      tone(ctx, 'triangle', 480, 720, now + 0.07, 0.08, 0.08);
      break;
    case 'giggle':
      tone(ctx, 'triangle', 460, 620, now, 0.08, 0.11);
      tone(ctx, 'triangle', 560, 740, now + 0.085, 0.08, 0.11);
      tone(ctx, 'sine', 660, 880, now + 0.17, 0.11, 0.1);
      break;
    case 'hop':
      tone(ctx, 'sine', 300, 640, now, 0.11, 0.13);
      tone(ctx, 'sine', 640, 520, now + 0.1, 0.07, 0.06);
      break;
    case 'tap':
      tone(ctx, 'sine', 520, 610, now, 0.055, 0.07);
      break;
    case 'lamp_click':
      tone(ctx, 'triangle', 980, 260, now, 0.035, 0.12);
      noiseBurst(ctx, now, 0.028, 2200, 1100, 2.2, 0.09);
      break;
    case 'cabinet_open':
      noiseBurst(ctx, now, 0.22, 320, 540, 2.4, 0.08);
      tone(ctx, 'sine', 190, 270, now + 0.02, 0.18, 0.07);
      break;
    case 'cabinet_close':
      noiseBurst(ctx, now, 0.14, 460, 180, 1.8, 0.11);
      tone(ctx, 'sine', 180, 75, now + 0.02, 0.12, 0.12);
      break;
    case 'chomp': case 'eat_crunch':
      noiseBurst(ctx, now, 0.06, 1600, 900, 1.4, 0.1);
      tone(ctx, 'triangle', 270, 145, now, 0.075, 0.13);
      noiseBurst(ctx, now + 0.13, 0.06, 1750, 980, 1.4, 0.09);
      tone(ctx, 'triangle', 320, 165, now + 0.13, 0.075, 0.12);
      tone(ctx, 'sine', 520, 880, now + 0.34, 0.14, 0.08);
      break;
    case 'drink_slurp':
      noiseBurst(ctx, now, 0.26, 650, 1450, 2.8, 0.08);
      tone(ctx, 'sine', 340, 760, now + 0.02, 0.18, 0.08);
      tone(ctx, 'sine', 540, 920, now + 0.2, 0.12, 0.07);
      break;
    case 'bubble':
      tone(ctx, 'sine', 380, 920, now, 0.09, 0.12);
      break;
    case 'splash':
      noiseBurst(ctx, now, 0.34, 920, 320, 0.9, 0.14);
      tone(ctx, 'sine', 420, 180, now + 0.02, 0.16, 0.09);
      break;
    case 'water_shake':
      for (let i = 0; i < 4; i++) noiseBurst(ctx, now + i * 0.09, 0.09, 1300 + i * 180, 700, 1.2, 0.08);
      break;
    case 'levelup':
      tone(ctx, 'triangle', 523, 523, now, 0.11, 0.12);
      tone(ctx, 'triangle', 659, 659, now + 0.1, 0.11, 0.12);
      tone(ctx, 'triangle', 784, 784, now + 0.2, 0.12, 0.13);
      tone(ctx, 'sine', 1046, 1046, now + 0.31, 0.28, 0.14);
      break;
    case 'catch': case 'buy_coin':
      tone(ctx, 'sine', 988, 988, now, 0.08, 0.11);
      tone(ctx, 'triangle', 1319, 1319, now + 0.065, 0.18, 0.11);
      break;
    case 'hazard':
      tone(ctx, 'sawtooth', 220, 115, now, 0.14, 0.08);
      break;
    case 'gameOver':
      tone(ctx, 'triangle', 523, 523, now, 0.1, 0.11);
      tone(ctx, 'triangle', 659, 659, now + 0.1, 0.1, 0.11);
      tone(ctx, 'sine', 784, 1046, now + 0.2, 0.26, 0.12);
      break;
    case 'affection':
      tone(ctx, 'sine', 587, 880, now, 0.14, 0.11);
      tone(ctx, 'sine', 784, 1174, now + 0.1, 0.22, 0.1);
      break;
    case 'kiss':
      tone(ctx, 'sine', 820, 1480, now, 0.065, 0.1);
      tone(ctx, 'sine', 1100, 420, now + 0.065, 0.09, 0.11);
      break;
    case 'pet_purr':
      noiseBurst(ctx, now, 0.38, 220, 180, 1.5, 0.06);
      tone(ctx, 'sine', 340, 440, now + 0.06, 0.22, 0.05);
      break;
    case 'wag':
      noiseBurst(ctx, now, 0.14, 720, 1150, 1.8, 0.045);
      break;
    case 'snore':
      tone(ctx, 'sine', 140, 185, now, 0.36, 0.055);
      noiseBurst(ctx, now + 0.04, 0.32, 340, 260, 2.0, 0.035);
      break;
    case 'tummy_growl':
      tone(ctx, 'triangle', 120, 72, now, 0.34, 0.075);
      tone(ctx, 'triangle', 95, 130, now + 0.18, 0.28, 0.06);
      break;
    case 'flies_buzz':
      tone(ctx, 'sawtooth', 235, 255, now, 0.26, 0.028);
      tone(ctx, 'sawtooth', 255, 220, now + 0.22, 0.22, 0.024);
      break;
    case 'pickup':
      tone(ctx, 'sine', 440, 790, now, 0.095, 0.11);
      tone(ctx, 'triangle', 680, 980, now + 0.055, 0.08, 0.075);
      break;
    case 'land':
      tone(ctx, 'sine', 210, 92, now, 0.1, 0.14);
      tone(ctx, 'triangle', 175, 250, now + 0.045, 0.065, 0.065);
      break;
    case 'flush': case 'toilet':
      noiseBurst(ctx, now, 0.52, 520, 1450, 3.2, 0.14);
      tone(ctx, 'sine', 660, 990, now + 0.42, 0.14, 0.09);
      break;
    case 'scrub': case 'bubble_scrub':
      noiseBurst(ctx, now, 0.14, 1100 + Math.random() * 450, 900, 1.6, 0.065);
      tone(ctx, 'sine', 420 + Math.random() * 160, 760 + Math.random() * 260, now + 0.04, 0.075, 0.085);
      break;
    case 'waterSpray':
      noiseBurst(ctx, now, 0.92, 2200, 2000, 0.85, 0.085);
      break;
  }
}
