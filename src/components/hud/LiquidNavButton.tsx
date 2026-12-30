import type { ReactNode } from 'react';
import { THEME_CONFIG } from '../../config/themeConfig';
import { StatGlitterParticles, StatPercentPill } from './StatGainOverlay';

interface LiquidNavButtonProps {
  label: string;
  icon: ReactNode;
  value?: number; // 0..100 for liquid-fill buttons; omit for solid button (Shop)
  solidBackground?: string;
  isActive?: boolean;
  showPercent?: boolean;
  isGlittering?: boolean;
  onClick: () => void;
}

export function getLiquidFillColor(value: number): string {
  const l = THEME_CONFIG.liquidNav;
  if (value >= l.highThreshold) return l.highColor;
  if (value >= l.midThreshold) return l.midColor;
  if (value >= l.lowThreshold) return l.lowColor;
  return l.criticalColor;
}

/**
 * Glossy circular bottom navigation button.
 * Supports either a solid glossy fill (Shop) or a dynamic bottom-to-top liquid fill
 * behind the icon tracking a 0–100 pet need value.
 */
export function LiquidNavButton({
  label,
  icon,
  value,
  solidBackground,
  isActive = false,
  showPercent = false,
  isGlittering = false,
  onClick
}: LiquidNavButtonProps) {
  const g = THEME_CONFIG.gameHud;
  const isLiquid = typeof value === 'number';
  const clamped = isLiquid ? Math.max(0, Math.min(100, Math.round(value))) : 0;
  const fillColor = isLiquid ? getLiquidFillColor(clamped) : undefined;

  return (
    <div className="relative flex shrink-0 items-center justify-center">
      {isLiquid && isGlittering && <StatGlitterParticles />}
      {isLiquid && (
        <StatPercentPill
          percent={clamped}
          visible={showPercent}
          isGlittering={isGlittering}
        />
      )}
      <button
        type="button"
        onClick={onClick}
        aria-label={isLiquid ? `${label} (${clamped}%)` : label}
        aria-pressed={isActive}
        className={`glossy-circle flex h-[56px] w-[56px] shrink-0 items-center justify-center sm:h-[60px] sm:w-[60px] ${
          isActive ? 'scale-[1.07]' : 'hover:brightness-105'
        } ${isGlittering ? 'stat-btn-glitter' : ''}`}
        style={{
          background: isLiquid ? g.navInterior : solidBackground ?? g.shopBg,
          borderColor: isLiquid ? g.navRim : 'rgba(42, 24, 16, 0.28)',
          boxShadow: isActive ? g.activeGlow : undefined
        }}
      >
        {/* Dynamic bottom-to-top liquid fill layer */}
        {isLiquid && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 transition-all ${
              isGlittering ? 'duration-75 ease-linear' : 'duration-500 ease-out'
            }`}
            style={{
              height: `${clamped}%`,
              background: `linear-gradient(180deg, ${fillColor} 0%, ${fillColor}E6 100%)`,
              boxShadow: clamped > 4 && clamped < 98 ? 'inset 0 2px 3px rgba(255, 255, 255, 0.45)' : undefined
            }}
          />
        )}

        {/* Top curved glass specular highlight */}
        <span className="glossy-sheen z-[2]" />

        {/* Inner subtle bottom depth shadow to match 3D mobile game buttons */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[3] rounded-full"
          style={{
            boxShadow: 'inset 0 -5px 8px rgba(0, 0, 0, 0.22), inset 0 2px 4px rgba(255, 255, 255, 0.24)'
          }}
        />

        {/* Crisp icon centered above liquid fill */}
        <span className="game-icon-shadow relative z-10 flex items-center justify-center">
          {icon}
        </span>
      </button>
    </div>
  );
}

