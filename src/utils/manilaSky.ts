import { useEffect, useState } from 'react';
import { CanvasTexture, ClampToEdgeWrapping, Color, LinearFilter, SRGBColorSpace } from 'three';

export type ManilaSkyPhase = 'dawn' | 'day' | 'sunset' | 'night';

export interface ManilaSkyState {
  phase: ManilaSkyPhase;
  hour: number;
  minute: number;
  skyTop: string;
  skyBottom: string;
  skyStops: readonly [string, string, string, string, string];
  sunColor: string;
  sunHaloColor: string;
  moonColor: string;
  moonHaloColor: string;
  sunY: number;
  sunOpacity: number;
  moonOpacity: number;
  starOpacity: number;
  cloudColor: string;
  cloudShadowColor: string;
  sunbeamColor: string;
  sunbeamOpacity: number;
  fogTint: string | null;
  exposure: number;
  lightRig: {
    ambientIntensity: number;
    ambientColor: string;
    hemisphereSky: string;
    hemisphereGround: string;
    hemisphereIntensity: number;
    keyPosition: [number, number, number];
    keyIntensity: number;
    keyColor: string;
    rimPosition: [number, number, number];
    rimIntensity: number;
    rimColor: string;
  };
}

interface SkyPalette {
  skyStops: [string, string, string, string, string];
  sunColor: string;
  sunHaloColor: string;
  moonColor: string;
  moonHaloColor: string;
  sunY: number;
  sunOpacity: number;
  moonOpacity: number;
  starOpacity: number;
  cloudColor: string;
  cloudShadowColor: string;
  sunbeamColor: string;
  sunbeamOpacity: number;
  fogTint: string;
  exposure: number;
  lightRig: ManilaSkyState['lightRig'];
}

const MANILA_FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Manila',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false
});

/** Smooth reference-inspired 5-stop gradients (sky only — no buildings). */
const SKY_PRESETS: Record<ManilaSkyPhase, SkyPalette> = {
  dawn: {
    skyStops: ['#9D8AD6', '#C69ECA', '#F3A7A6', '#FCD19C', '#FFF0C4'],
    sunColor: '#FFF3B5',
    sunHaloColor: '#FFD692',
    moonColor: '#FFF8DA',
    moonHaloColor: '#D6CCFF',
    sunY: -0.18,
    sunOpacity: 1,
    moonOpacity: 0,
    starOpacity: 0.14,
    cloudColor: '#FFF0EA',
    cloudShadowColor: '#F6C8D0',
    sunbeamColor: '#FFDAB8',
    sunbeamOpacity: 0.14,
    fogTint: '#F5DFD2',
    exposure: 1.01,
    lightRig: {
      ambientIntensity: 0.4, ambientColor: '#FFE8D8', hemisphereSky: '#FFDEC8', hemisphereGround: '#C08662', hemisphereIntensity: 0.68,
      keyPosition: [-2.8, 2.7, 2.6], keyIntensity: 1.72, keyColor: '#FFCEAA', rimPosition: [1.6, 2.4, -2.1], rimIntensity: 0.96, rimColor: '#F2CFE3'
    }
  },
  day: {
    skyStops: ['#3AB6F5', '#69D1FA', '#A8E9FF', '#DCF6FF', '#FFF8E3'],
    sunColor: '#FFF9BD',
    sunHaloColor: '#FFE58A',
    moonColor: '#FFF8DA',
    moonHaloColor: '#C8D8FF',
    sunY: 0.34,
    sunOpacity: 1,
    moonOpacity: 0,
    starOpacity: 0,
    cloudColor: '#FFFFFF',
    cloudShadowColor: '#DCF0FF',
    sunbeamColor: '#FFF4CC',
    sunbeamOpacity: 0.15,
    fogTint: '#F4EAE0',
    exposure: 1.05,
    lightRig: {
      ambientIntensity: 0.42, ambientColor: '#FFF3E0', hemisphereSky: '#FFF5E2', hemisphereGround: '#C88D5E', hemisphereIntensity: 0.72,
      keyPosition: [-2.4, 3.6, 2.8], keyIntensity: 2.05, keyColor: '#FFE1AD', rimPosition: [1.6, 2.4, -2.1], rimIntensity: 1.08, rimColor: '#EADCF8'
    }
  },
  sunset: {
    skyStops: ['#7E356B', '#B84C72', '#E17064', '#F79F5B', '#FCD57B'],
    sunColor: '#FFF1AA',
    sunHaloColor: '#FFB668',
    moonColor: '#FFF8DA',
    moonHaloColor: '#E0C8FF',
    sunY: -0.26,
    sunOpacity: 1,
    moonOpacity: 0,
    starOpacity: 0.12,
    cloudColor: '#FCD2C6',
    cloudShadowColor: '#CE7384',
    sunbeamColor: '#FFB78A',
    sunbeamOpacity: 0.18,
    fogTint: '#F2D2BE',
    exposure: 0.99,
    lightRig: {
      ambientIntensity: 0.37, ambientColor: '#FFD9BD', hemisphereSky: '#FFBE99', hemisphereGround: '#AA7054', hemisphereIntensity: 0.64,
      keyPosition: [-2.8, 2.4, 2.5], keyIntensity: 1.62, keyColor: '#FFAD78', rimPosition: [1.6, 2.4, -2.1], rimIntensity: 0.95, rimColor: '#E8B8D9'
    }
  },
  night: {
    skyStops: ['#1E1F4B', '#323572', '#4D5599', '#6B7EB2', '#8FA7CE'],
    sunColor: '#FFF1AA',
    sunHaloColor: '#FFD888',
    moonColor: '#FFF9DE',
    moonHaloColor: '#C5D3FF',
    sunY: 0.3,
    sunOpacity: 0,
    moonOpacity: 1,
    starOpacity: 1,
    cloudColor: '#6675AE',
    cloudShadowColor: '#485489',
    sunbeamColor: '#B8C8FF',
    sunbeamOpacity: 0.08,
    fogTint: '#434A70',
    exposure: 0.98,
    lightRig: {
      ambientIntensity: 0.38, ambientColor: '#D6DCFF', hemisphereSky: '#7884C4', hemisphereGround: '#4A363D', hemisphereIntensity: 0.62,
      keyPosition: [-2.2, 3.4, 2.6], keyIntensity: 1.32, keyColor: '#EBD9C8', rimPosition: [1.5, 2.3, -2.1], rimIntensity: 0.92, rimColor: '#B4BEFF'
    }
  }
};

/** 24-hour continuous color keyframes (in minutes since midnight, `Asia/Manila`). */
const KEYFRAMES: readonly { min: number; phase: ManilaSkyPhase }[] = [
  { min: 0, phase: 'night' },
  { min: 270, phase: 'night' },   // 04:30
  { min: 345, phase: 'dawn' },    // 05:45
  { min: 435, phase: 'dawn' },    // 07:15
  { min: 525, phase: 'day' },     // 08:45
  { min: 975, phase: 'day' },     // 16:15
  { min: 1055, phase: 'sunset' }, // 17:35
  { min: 1110, phase: 'sunset' }, // 18:30
  { min: 1170, phase: 'night' },  // 19:30
  { min: 1440, phase: 'night' }
];

const _cA = new Color();
const _cB = new Color();
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerpHex = (a: string, b: string, t: number): string => {
  if (t <= 0.001) return a;
  if (t >= 0.999) return b;
  _cA.set(a).lerp(_cB.set(b), t);
  return `#${_cA.getHexString()}`;
};

/** Resolve continuous `Asia/Manila` clock state with smooth multi-stop gradient blending. */
export function getManilaSkyState(date: Date = new Date()): ManilaSkyState {
  const parts = MANILA_FMT.formatToParts(date);
  const rawHour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
  const rawMinute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const hour = Number.isFinite(rawHour) ? rawHour % 24 : 12;
  const minute = Number.isFinite(rawMinute) ? rawMinute : 0;
  const nowMin = hour * 60 + minute;

  let phase: ManilaSkyPhase = 'night';
  if (hour >= 5 && hour <= 7) phase = 'dawn';
  else if (hour >= 8 && hour <= 16) phase = 'day';
  else if (hour >= 17 && hour <= 18) phase = 'sunset';

  let k0 = KEYFRAMES[0], k1 = KEYFRAMES[1];
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (nowMin >= KEYFRAMES[i].min && nowMin <= KEYFRAMES[i + 1].min) {
      k0 = KEYFRAMES[i]; k1 = KEYFRAMES[i + 1]; break;
    }
  }
  const t = smooth(k1.min === k0.min ? 0 : Math.min(1, Math.max(0, (nowMin - k0.min) / (k1.min - k0.min))));
  const a = SKY_PRESETS[k0.phase], b = SKY_PRESETS[k1.phase];
  const skyStops: [string, string, string, string, string] = [
    lerpHex(a.skyStops[0], b.skyStops[0], t),
    lerpHex(a.skyStops[1], b.skyStops[1], t),
    lerpHex(a.skyStops[2], b.skyStops[2], t),
    lerpHex(a.skyStops[3], b.skyStops[3], t),
    lerpHex(a.skyStops[4], b.skyStops[4], t)
  ];

  return {
    phase, hour, minute,
    skyTop: skyStops[0],
    skyBottom: skyStops[4],
    skyStops,
    sunColor: lerpHex(a.sunColor, b.sunColor, t),
    sunHaloColor: lerpHex(a.sunHaloColor, b.sunHaloColor, t),
    moonColor: lerpHex(a.moonColor, b.moonColor, t),
    moonHaloColor: lerpHex(a.moonHaloColor, b.moonHaloColor, t),
    sunY: lerp(a.sunY, b.sunY, t),
    sunOpacity: lerp(a.sunOpacity, b.sunOpacity, t),
    moonOpacity: lerp(a.moonOpacity, b.moonOpacity, t),
    starOpacity: lerp(a.starOpacity, b.starOpacity, t),
    cloudColor: lerpHex(a.cloudColor, b.cloudColor, t),
    cloudShadowColor: lerpHex(a.cloudShadowColor, b.cloudShadowColor, t),
    sunbeamColor: lerpHex(a.sunbeamColor, b.sunbeamColor, t),
    sunbeamOpacity: lerp(a.sunbeamOpacity, b.sunbeamOpacity, t),
    fogTint: phase === 'day' ? null : lerpHex(a.fogTint, b.fogTint, t),
    exposure: lerp(a.exposure, b.exposure, t),
    lightRig: {
      ambientIntensity: lerp(a.lightRig.ambientIntensity, b.lightRig.ambientIntensity, t),
      ambientColor: lerpHex(a.lightRig.ambientColor, b.lightRig.ambientColor, t),
      hemisphereSky: lerpHex(a.lightRig.hemisphereSky, b.lightRig.hemisphereSky, t),
      hemisphereGround: lerpHex(a.lightRig.hemisphereGround, b.lightRig.hemisphereGround, t),
      hemisphereIntensity: lerp(a.lightRig.hemisphereIntensity, b.lightRig.hemisphereIntensity, t),
      keyPosition: [
        lerp(a.lightRig.keyPosition[0], b.lightRig.keyPosition[0], t),
        lerp(a.lightRig.keyPosition[1], b.lightRig.keyPosition[1], t),
        lerp(a.lightRig.keyPosition[2], b.lightRig.keyPosition[2], t)
      ],
      keyIntensity: lerp(a.lightRig.keyIntensity, b.lightRig.keyIntensity, t),
      keyColor: lerpHex(a.lightRig.keyColor, b.lightRig.keyColor, t),
      rimPosition: a.lightRig.rimPosition,
      rimIntensity: lerp(a.lightRig.rimIntensity, b.lightRig.rimIntensity, t),
      rimColor: lerpHex(a.lightRig.rimColor, b.lightRig.rimColor, t)
    }
  };
}

/** React hook synced to real-time `Asia/Manila`, refreshing every 60 seconds. */
export function useManilaSky(refreshMs = 60_000): ManilaSkyState {
  const [sky, setSky] = useState<ManilaSkyState>(() => getManilaSkyState());
  useEffect(() => {
    const sync = () => setSky(getManilaSkyState());
    const id = window.setInterval(sync, refreshMs);
    return () => window.clearInterval(id);
  }, [refreshMs]);
  return sky;
}

function makeCanvasTex(c: HTMLCanvasElement): CanvasTexture {
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  tex.magFilter = LinearFilter;
  tex.wrapS = ClampToEdgeWrapping;
  tex.wrapT = ClampToEdgeWrapping;
  return tex;
}

/** Crisp 5-stop vertical gradient sky texture (matching uploaded palettes, no buildings). */
export function createSkyGradientTexture(stops: readonly [string, string, string, string, string]): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, stops[0]);
    grad.addColorStop(0.28, stops[1]);
    grad.addColorStop(0.56, stops[2]);
    grad.addColorStop(0.8, stops[3]);
    grad.addColorStop(1.0, stops[4]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 512);
  }
  return makeCanvasTex(c);
}

/** Warm sun disc with soft concentric radial glow halo matching the reference art. */
export function createSunHaloTexture(coreHex: string, haloHex: string): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const cx = 128, cy = 128;
    const g = ctx.createRadialGradient(cx, cy, 18, cx, cy, 124);
    g.addColorStop(0.0, coreHex);
    g.addColorStop(0.26, haloHex);
    g.addColorStop(0.55, `${haloHex}55`);
    g.addColorStop(1.0, `${haloHex}00`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle soft concentric atmospheric rings
    for (const [r, alpha] of [[56, 0.22], [78, 0.13], [100, 0.06]] as const) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = haloHex; ctx.globalAlpha = alpha; ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.fillStyle = coreHex; ctx.fill();
  }
  return makeCanvasTex(c);
}

/** Clean transparent-cutout glowing crescent moon over concentric soft radial halo (zero grey circle!). */
export function createCrescentMoonTexture(moonHex: string, haloHex: string): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const cx = 128, cy = 128;
    const g = ctx.createRadialGradient(cx, cy, 14, cx, cy, 122);
    g.addColorStop(0.0, `${haloHex}C8`);
    g.addColorStop(0.32, `${haloHex}66`);
    g.addColorStop(0.65, `${haloHex}22`);
    g.addColorStop(1.0, `${haloHex}00`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    for (const [r, alpha] of [[52, 0.18], [76, 0.1], [100, 0.05]] as const) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = alpha; ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Punch clean transparent crescent on an isolated canvas so background sky shines straight through!
    const moonCanvas = document.createElement('canvas');
    moonCanvas.width = 160; moonCanvas.height = 160;
    const mctx = moonCanvas.getContext('2d');
    if (mctx) {
      mctx.fillStyle = moonHex;
      mctx.beginPath(); mctx.arc(80, 80, 42, 0, Math.PI * 2); mctx.fill();
      mctx.globalCompositeOperation = 'destination-out';
      mctx.beginPath(); mctx.arc(98, 68, 36, 0, Math.PI * 2); mctx.fill();
      mctx.globalCompositeOperation = 'source-over';
      ctx.shadowColor = moonHex;
      ctx.shadowBlur = 18;
      ctx.drawImage(moonCanvas, cx - 80, cy - 80);
      ctx.shadowBlur = 0;
    }
  }
  return makeCanvasTex(c);
}

/** Stylized fluffy pastel cloud texture with soft vertical gradient shading. */
export function createCloudTexture(topHex: string, shadowHex: string): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 22, 0, 108);
    grad.addColorStop(0.0, topHex);
    grad.addColorStop(0.7, topHex);
    grad.addColorStop(1.0, shadowHex);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(22, 66, 212, 42, 21);
    ctx.arc(72, 68, 30, 0, Math.PI * 2);
    ctx.arc(118, 50, 42, 0, Math.PI * 2);
    ctx.arc(168, 62, 34, 0, Math.PI * 2);
    ctx.arc(204, 78, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeCanvasTex(c);
}

/** Soft 4-point twinkling star sprite texture. */
export function createStarTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 28);
    g.addColorStop(0, 'rgba(255,250,224,1)');
    g.addColorStop(0.35, 'rgba(255,246,204,0.55)');
    g.addColorStop(1, 'rgba(255,246,204,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#FFFCE8';
    ctx.beginPath();
    ctx.moveTo(32, 6); ctx.quadraticCurveTo(34, 30, 58, 32);
    ctx.quadraticCurveTo(34, 34, 32, 58); ctx.quadraticCurveTo(30, 34, 6, 32);
    ctx.quadraticCurveTo(30, 30, 32, 6);
    ctx.fill();
  }
  return makeCanvasTex(c);
}

/** Ultra-faint diagonal glass reflection streak texture. */
export function createGlassSheenTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.translate(128, 128);
    ctx.rotate(-Math.PI / 4.4);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(-160, -68, 320, 34);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(-160, -18, 320, 14);
  }
  return makeCanvasTex(c);
}
