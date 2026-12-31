import { useEffect, useState } from 'react';

export type ManilaSkyPhase = 'dawn' | 'day' | 'sunset' | 'night';

export interface ManilaSkyState {
  phase: ManilaSkyPhase;
  hour: number;
  minute: number;
  skyTop: string;
  skyBottom: string;
  sunColor: string;
  sunY: number;
  cloudColor: string;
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

const MANILA_FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Manila',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false
});

const SKY_PRESETS: Record<ManilaSkyPhase, Omit<ManilaSkyState, 'phase' | 'hour' | 'minute'>> = {
  dawn: {
    skyTop: '#F7B7A8',
    skyBottom: '#FFE4C9',
    sunColor: '#FFD6A0',
    sunY: 0.02,
    cloudColor: '#FFF3EB',
    sunbeamColor: '#FFD9BA',
    sunbeamOpacity: 0.14,
    fogTint: '#F5DFD2',
    exposure: 1.01,
    lightRig: {
      ambientIntensity: 0.4,
      ambientColor: '#FFE8D8',
      hemisphereSky: '#FFDEC8',
      hemisphereGround: '#C08662',
      hemisphereIntensity: 0.68,
      keyPosition: [-2.8, 2.7, 2.6],
      keyIntensity: 1.72,
      keyColor: '#FFCEAA',
      rimPosition: [1.6, 2.4, -2.1],
      rimIntensity: 0.96,
      rimColor: '#F2CFE3'
    }
  },
  day: {
    skyTop: '#A8DCFF',
    skyBottom: '#EBF8FF',
    sunColor: '#FFE79E',
    sunY: 0.28,
    cloudColor: '#FFFFFF',
    sunbeamColor: '#FFF4CC',
    sunbeamOpacity: 0.15,
    fogTint: null,
    exposure: 1.05,
    lightRig: {
      ambientIntensity: 0.42,
      ambientColor: '#FFF3E0',
      hemisphereSky: '#FFF5E2',
      hemisphereGround: '#C88D5E',
      hemisphereIntensity: 0.72,
      keyPosition: [-2.4, 3.6, 2.8],
      keyIntensity: 2.05,
      keyColor: '#FFE1AD',
      rimPosition: [1.6, 2.4, -2.1],
      rimIntensity: 1.08,
      rimColor: '#EADCF8'
    }
  },
  sunset: {
    skyTop: '#F28B6B',
    skyBottom: '#FFD2A1',
    sunColor: '#FFBA7A',
    sunY: 0.0,
    cloudColor: '#FFE8D6',
    sunbeamColor: '#FFB78A',
    sunbeamOpacity: 0.18,
    fogTint: '#F2D2BE',
    exposure: 0.99,
    lightRig: {
      ambientIntensity: 0.37,
      ambientColor: '#FFD9BD',
      hemisphereSky: '#FFBE99',
      hemisphereGround: '#AA7054',
      hemisphereIntensity: 0.64,
      keyPosition: [-2.8, 2.4, 2.5],
      keyIntensity: 1.62,
      keyColor: '#FFAD78',
      rimPosition: [1.6, 2.4, -2.1],
      rimIntensity: 0.95,
      rimColor: '#E8B8D9'
    }
  },
  night: {
    skyTop: '#161C3B',
    skyBottom: '#2F3B6D',
    sunColor: '#FFF3BF',
    sunY: 0.28,
    cloudColor: '#5D6A9C',
    sunbeamColor: '#B8C8FF',
    sunbeamOpacity: 0.07,
    fogTint: '#434A70',
    exposure: 0.98,
    lightRig: {
      ambientIntensity: 0.38,
      ambientColor: '#D6DCFF',
      hemisphereSky: '#7884C4',
      hemisphereGround: '#4A363D',
      hemisphereIntensity: 0.62,
      keyPosition: [-2.2, 3.4, 2.6],
      keyIntensity: 1.32,
      keyColor: '#EBD9C8',
      rimPosition: [1.5, 2.3, -2.1],
      rimIntensity: 0.92,
      rimColor: '#B4BEFF'
    }
  }
};

/** Resolve real-time `Asia/Manila` clock hour/minute and sky preset. */
export function getManilaSkyState(date: Date = new Date()): ManilaSkyState {
  const parts = MANILA_FMT.formatToParts(date);
  const rawHour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
  const rawMinute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const hour = Number.isFinite(rawHour) ? rawHour % 24 : 12;
  const minute = Number.isFinite(rawMinute) ? rawMinute : 0;

  let phase: ManilaSkyPhase = 'night';
  if (hour >= 5 && hour <= 7) phase = 'dawn';
  else if (hour >= 8 && hour <= 16) phase = 'day';
  else if (hour >= 17 && hour <= 18) phase = 'sunset';

  return { phase, hour, minute, ...SKY_PRESETS[phase] };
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

