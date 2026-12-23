import { THEME_CONFIG } from '../../config/themeConfig';

interface PesoCoinProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZES = {
  sm: 'h-[18px] w-[18px] text-[10px]',
  md: 'h-[24px] w-[24px] text-[13px]',
  lg: 'h-[40px] w-[40px] text-[22px]'
} as const;

/** Glossy gold Philippine Peso (₱) coin badge used in TopHud, Shop, and Mini-Game UI. */
export function PesoCoin({ size = 'md', className = '' }: PesoCoinProps) {
  const g = THEME_CONFIG.gameHud;

  return (
    <span
      aria-hidden="true"
      className={`peso-coin-shadow relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold leading-none ${SIZES[size]} ${className}`}
      style={{
        background: g.pesoBg,
        border: `1.5px solid ${g.pesoBorder}`,
        color: g.pesoText
      }}
    >
      <span className="glossy-sheen" />
      <span className="relative z-10 translate-y-[0.5px] font-bold">₱</span>
    </span>
  );
}

