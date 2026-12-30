import { BGM_CONFIG, SOUND_PRELOAD_FILES, SPRAY_CONFIG } from '../config/soundConfig';

/** Shared Web Audio context, AudioBuffer preloader, BGM loop, and continuous shower spray controller. */
let audioCtx: AudioContext | null = null;
let unlocked = false;
let preloadStarted = false;
const bufferCache = new Map<string, AudioBuffer>();
const failedUrls = new Set<string>();
const inflight = new Map<string, Promise<AudioBuffer | null>>();

let bgmSource: AudioBufferSourceNode | null = null, bgmGain: GainNode | null = null;
let bgmMutedState = true, bgmSleepState = false, bgmLoading = false, bgmHiddenPaused = false, visBound = false;
let spraySource: AudioBufferSourceNode | null = null, sprayGain: GainNode | null = null, sprayStopTimer: number | null = null;

export function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  return audioCtx;
}

function bindVisibility(): void {
  if (visBound || typeof document === 'undefined') return;
  visBound = true;
  document.addEventListener('visibilitychange', () => {
    const ctx = audioCtx;
    if (!ctx) return;
    if (document.hidden) {
      bgmHiddenPaused = true;
      stopSprayLoop(0.05);
      if (ctx.state === 'running') void ctx.suspend().catch(() => {});
    } else {
      bgmHiddenPaused = false;
      if (unlocked && ctx.state === 'suspended') void ctx.resume().then(() => applyBgmGain(false)).catch(() => {});
    }
  });
}

async function fetchDecode(url: string): Promise<AudioBuffer | null> {
  if (bufferCache.has(url)) return bufferCache.get(url)!;
  if (failedUrls.has(url)) return null;
  const pending = inflight.get(url);
  if (pending) return pending;
  const ctx = getAudioContext();
  if (!ctx) return null;
  const task = (async () => {
    try {
      const res = await fetch(url);
      if (!res.ok || (res.headers.get('content-type') ?? '').includes('text/html')) throw new Error('Bad response');
      const buf = await ctx.decodeAudioData((await res.arrayBuffer()).slice(0));
      bufferCache.set(url, buf); return buf;
    } catch { failedUrls.add(url); return null; }
    finally { inflight.delete(url); }
  })();
  inflight.set(url, task); return task;
}

/** Preload all SFX buffers once (non-blocking; failures silently keep synth fallback). */
export function preloadSfxBuffers(): void {
  if (preloadStarted || typeof window === 'undefined') return;
  preloadStarted = true;
  for (const url of SOUND_PRELOAD_FILES) void fetchDecode(url);
}

function applyBgmGain(immediate: boolean): void {
  const ctx = audioCtx;
  if (!ctx || !bgmGain) return;
  const target = bgmMutedState || bgmHiddenPaused ? 0 : bgmSleepState ? BGM_CONFIG.sleepVolume : BGM_CONFIG.volume;
  const now = ctx.currentTime; bgmGain.gain.cancelScheduledValues(now);
  if (immediate) bgmGain.gain.setValueAtTime(target, now);
  else { bgmGain.gain.setValueAtTime(bgmGain.gain.value, now); bgmGain.gain.linearRampToValueAtTime(target, now + BGM_CONFIG.fadeSec); }
}

function startBgmIfReady(): void {
  if (bgmSource || bgmMutedState || !unlocked || bgmLoading) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const begin = (buf: AudioBuffer) => {
    if (bgmSource || bgmMutedState) return;
    if (!bgmGain) { bgmGain = ctx.createGain(); bgmGain.gain.value = 0.0001; bgmGain.connect(ctx.destination); }
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true; src.connect(bgmGain);
    src.onended = () => { if (bgmSource === src) bgmSource = null; };
    bgmSource = src; bgmGain.gain.setValueAtTime(0.0001, ctx.currentTime); src.start(0); applyBgmGain(false);
  };
  const cached = bufferCache.get(BGM_CONFIG.file);
  if (cached) { begin(cached); return; }
  bgmLoading = true;
  void fetchDecode(BGM_CONFIG.file).then((buf) => { bgmLoading = false; if (buf) begin(buf); });
}

/** Unlock AudioContext on first user gesture (iOS Safari safe) and begin gentle BGM/preload. */
export function unlockAudioEngine(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  bindVisibility();
  if (!unlocked) {
    try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0); } catch { /* ignore */ }
  }
  unlocked = true; if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  preloadSfxBuffers(); startBgmIfReady();
}

/** Update desired BGM mute & sleep-ducking state. */
export function updateBgmState(muted: boolean, isSleeping: boolean): void {
  bgmMutedState = muted; bgmSleepState = isSleeping;
  if (!muted && unlocked) startBgmIfReady();
  applyBgmGain(false);
}

/** Play a preloaded MP3 AudioBuffer if ready; returns false to trigger synthesized fallback. */
export function playAudioBuffer(url: string, volume: number, rateJitter = 0): boolean {
  const buf = bufferCache.get(url);
  if (!buf) { if (unlocked && !failedUrls.has(url)) void fetchDecode(url); return false; }
  const ctx = getAudioContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  const src = ctx.createBufferSource(), gain = ctx.createGain();
  src.buffer = buf;
  if (rateJitter > 0) src.playbackRate.value = 1 + (Math.random() * 2 - 1) * rateJitter;
  gain.gain.value = volume; src.connect(gain); gain.connect(ctx.destination); src.start(0);
  return true;
}

/** Start/fade-in continuous looping shower water spray using preloaded MP3 or noise fallback buffer. */
export function startSprayLoop(buildFallback: (ctx: AudioContext) => AudioBuffer): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (!unlocked) unlockAudioEngine();
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  if (sprayStopTimer !== null) { window.clearTimeout(sprayStopTimer); sprayStopTimer = null; }
  if (!bufferCache.has(SPRAY_CONFIG.file) && !failedUrls.has(SPRAY_CONFIG.file)) void fetchDecode(SPRAY_CONFIG.file);

  const now = ctx.currentTime;
  if (!sprayGain) { sprayGain = ctx.createGain(); sprayGain.gain.value = 0.0001; sprayGain.connect(ctx.destination); }
  if (!spraySource) {
    const src = ctx.createBufferSource();
    src.buffer = bufferCache.get(SPRAY_CONFIG.file) ?? buildFallback(ctx);
    src.loop = true; src.connect(sprayGain);
    src.onended = () => { if (spraySource === src) spraySource = null; };
    spraySource = src; sprayGain.gain.setValueAtTime(0.0001, now); src.start(0);
  }
  sprayGain.gain.cancelScheduledValues(now);
  sprayGain.gain.setValueAtTime(Math.max(0.0001, sprayGain.gain.value), now);
  sprayGain.gain.linearRampToValueAtTime(SPRAY_CONFIG.volume, now + SPRAY_CONFIG.fadeInSec);
}

/** Smoothly fade out and stop the continuous shower spray loop. */
export function stopSprayLoop(fadeOutSec: number = SPRAY_CONFIG.fadeOutSec): void {
  if (!audioCtx || !sprayGain || !spraySource) return;
  const now = audioCtx.currentTime;
  sprayGain.gain.cancelScheduledValues(now);
  sprayGain.gain.setValueAtTime(Math.max(0.0001, sprayGain.gain.value), now);
  sprayGain.gain.linearRampToValueAtTime(0.0001, now + fadeOutSec);
  if (sprayStopTimer !== null) window.clearTimeout(sprayStopTimer);
  const srcToStop = spraySource;
  sprayStopTimer = window.setTimeout(() => {
    sprayStopTimer = null;
    try { srcToStop.stop(); srcToStop.disconnect(); } catch { /* already stopped */ }
    if (spraySource === srcToStop) spraySource = null;
  }, Math.ceil(fadeOutSec * 1000) + 30);
}
