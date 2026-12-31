import {
  Bath, BedDouble, Cloud, Coins, DoorOpen, Droplets, FileText, Gamepad2,
  Home, Moon, Music, PartyPopper, Radio, RefreshCw, Refrigerator, ShoppingBag,
  ShowerHead, Sparkles, Sun, Utensils, Zap
} from 'lucide-react';
import type { CSSProperties } from 'react';
import { GameIcon } from './GameIcon';

interface AnyGameIconProps {
  /** Public SVG/PNG path (`/assets/...`) OR semantic Lucide token (`lucide:...`). */
  icon?: string | null;
  alt?: string;
  size?: number;
  className?: string;
  color?: string;
  style?: CSSProperties;
}

const LUCIDE_MAP = {
  music: Music,
  droplets: Droplets,
  party: PartyPopper,
  sun: Sun,
  moon: Moon,
  note: FileText,
  radio: Radio,
  bath: Bath,
  shower: ShowerHead,
  fridge: Refrigerator,
  utensils: Utensils,
  bed: BedDouble,
  door: DoorOpen,
  window: Home,
  cloud: Cloud,
  refresh: RefreshCw,
  gamepad: Gamepad2,
  coins: Coins,
  bag: ShoppingBag,
  zap: Zap
} as const;

/** Renders either a moddable `<GameIcon>` image or a matching crisp Lucide vector icon. */
export function AnyGameIcon({
  icon,
  alt = '',
  size = 20,
  className = '',
  color,
  style
}: AnyGameIconProps) {
  if (!icon || icon.startsWith('/')) {
    return <GameIcon src={icon} alt={alt} size={size} className={className} style={style} />;
  }

  const key = icon.startsWith('lucide:') ? icon.slice(7) : '';
  const Comp = (LUCIDE_MAP as Record<string, typeof Sparkles>)[key] ?? Sparkles;
  return (
    <Comp
      className={`shrink-0 ${className}`}
      style={{ width: size, height: size, color, ...style }}
      strokeWidth={2.2}
      aria-hidden={!alt || undefined}
      aria-label={alt || undefined}
    />
  );
}

