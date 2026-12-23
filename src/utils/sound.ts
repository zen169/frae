import type { SoundKind } from '../types/game';

/** Zero-dependency Web Audio synthesizer for gentle cozy pet sounds. */
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  return audioCtx;
}

/** Unlock AudioContext on first user gesture (required by iOS Safari). */
export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
}

function playTone(
  ctx: AudioContext,
  type: OscillatorType,
  startFreq: number,
  endFreq: number,
  startTime: number,
  duration: number,
  gainPeak: number
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, startTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(gainPeak, startTime + Math.min(0.025, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

/** Play a soft procedural sound cue unless muted. */
export function playSound(kind: SoundKind, muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});

  const now = ctx.currentTime;
  switch (kind) {
    case 'yip':
      playTone(ctx, 'triangle', 520, 880, now, 0.14, 0.14);
      playTone(ctx, 'sine', 784, 1046, now + 0.08, 0.18, 0.09);
      break;
    case 'boop':
      playTone(ctx, 'sine', 640, 290, now, 0.09, 0.15);
      playTone(ctx, 'triangle', 480, 720, now + 0.07, 0.08, 0.08);
      break;
    case 'giggle':
      playTone(ctx, 'triangle', 460, 620, now, 0.08, 0.11);
      playTone(ctx, 'triangle', 560, 740, now + 0.085, 0.08, 0.11);
      playTone(ctx, 'sine', 660, 880, now + 0.17, 0.11, 0.1);
      break;
    case 'hop':
      playTone(ctx, 'sine', 300, 640, now, 0.11, 0.13);
      playTone(ctx, 'sine', 640, 520, now + 0.1, 0.07, 0.06);
      break;
    case 'tap':
      playTone(ctx, 'sine', 520, 610, now, 0.055, 0.07);
      break;
    case 'chomp':
      playTone(ctx, 'triangle', 270, 145, now, 0.075, 0.14);
      playTone(ctx, 'triangle', 310, 165, now + 0.13, 0.075, 0.13);
      playTone(ctx, 'triangle', 350, 185, now + 0.26, 0.08, 0.12);
      playTone(ctx, 'sine', 520, 880, now + 0.42, 0.14, 0.09);
      break;
    case 'bubble':
      playTone(ctx, 'sine', 380, 920, now, 0.09, 0.12);
      break;
    case 'levelup':
      playTone(ctx, 'triangle', 523, 523, now, 0.11, 0.12);
      playTone(ctx, 'triangle', 659, 659, now + 0.1, 0.11, 0.12);
      playTone(ctx, 'triangle', 784, 784, now + 0.2, 0.12, 0.13);
      playTone(ctx, 'sine', 1046, 1046, now + 0.31, 0.28, 0.14);
      break;
    case 'catch':
      playTone(ctx, 'sine', 580, 980, now, 0.09, 0.11);
      playTone(ctx, 'triangle', 880, 1175, now + 0.05, 0.08, 0.07);
      break;
    case 'hazard':
      playTone(ctx, 'sawtooth', 220, 115, now, 0.14, 0.08);
      break;
    case 'gameOver':
      playTone(ctx, 'triangle', 523, 523, now, 0.1, 0.11);
      playTone(ctx, 'triangle', 659, 659, now + 0.1, 0.1, 0.11);
      playTone(ctx, 'sine', 784, 1046, now + 0.2, 0.26, 0.12);
      break;
    case 'affection':
      playTone(ctx, 'sine', 587, 880, now, 0.14, 0.11);
      playTone(ctx, 'sine', 784, 1174, now + 0.1, 0.22, 0.1);
      break;
    case 'pickup':
      playTone(ctx, 'sine', 440, 790, now, 0.095, 0.11);
      playTone(ctx, 'triangle', 680, 980, now + 0.055, 0.08, 0.075);
      break;
    case 'land':
      playTone(ctx, 'sine', 210, 92, now, 0.1, 0.14);
      playTone(ctx, 'triangle', 175, 250, now + 0.045, 0.065, 0.065);
      break;
    case 'flush': {
      // Playful bubbly swirl burst + tiny happy chime
      const len = Math.floor(ctx.sampleRate * 0.52);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(1450, now + 0.24);
      filter.frequency.exponentialRampToValueAtTime(380, now + 0.5);
      filter.Q.value = 3.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      src.connect(filter); filter.connect(g); g.connect(ctx.destination);
      src.start(now); src.stop(now + 0.54);
      playTone(ctx, 'sine', 660, 990, now + 0.42, 0.14, 0.09);
      break;
    }
    case 'scrub': {
      const len = Math.floor(ctx.sampleRate * 0.14), buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = buf; f.type = 'bandpass'; f.frequency.setValueAtTime(1100 + Math.random() * 450, now); f.Q.value = 1.6; g.gain.setValueAtTime(0.065, now);
      src.connect(f); f.connect(g); g.connect(ctx.destination); src.start(now); src.stop(now + 0.15);
      playTone(ctx, 'sine', 420 + Math.random() * 160, 760 + Math.random() * 260, now + 0.04, 0.075, 0.085);
      break;
    }
    case 'waterSpray': {
      const len = Math.floor(ctx.sampleRate * 0.92), buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.sin(Math.min(1, i / (ctx.sampleRate * 0.1)) * Math.PI * 0.5) * Math.min(1, (len - i) / (ctx.sampleRate * 0.18));
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = buf; f.type = 'bandpass'; f.frequency.setValueAtTime(2200, now); f.Q.value = 0.85; g.gain.setValueAtTime(0.085, now);
      src.connect(f); f.connect(g); g.connect(ctx.destination); src.start(now); src.stop(now + 0.94);
      break;
    }
  }
}

