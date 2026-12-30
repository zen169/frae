import type { CSSProperties } from 'react';

interface SparkleSpec {
  left: string;
  top: string;
  size: number;
  color: string;
  sx: string;
  sy: string;
  sc: number;
  rot: string;
  dur: string;
  delay: string;
  kind: 'star' | 'dot';
}

const SPARKLES: readonly SparkleSpec[] = [
  { left: '16%', top: '14%', size: 12, color: '#FFE87C', sx: '-10px', sy: '-28px', sc: 1.05, rot: '-24deg', dur: '900ms', delay: '0ms', kind: 'star' },
  { left: '34%', top: '4%', size: 14, color: '#FFFFFF', sx: '-5px', sy: '-36px', sc: 1.15, rot: '22deg', dur: '980ms', delay: '160ms', kind: 'star' },
  { left: '54%', top: '0%', size: 11, color: '#FFD45C', sx: '4px', sy: '-34px', sc: 1.0, rot: '-18deg', dur: '860ms', delay: '320ms', kind: 'star' },
  { left: '72%', top: '5%', size: 14, color: '#FFF6D6', sx: '8px', sy: '-32px', sc: 1.12, rot: '26deg', dur: '950ms', delay: '90ms', kind: 'star' },
  { left: '86%', top: '16%', size: 11, color: '#FFE27A', sx: '12px', sy: '-24px', sc: 0.95, rot: '18deg', dur: '840ms', delay: '420ms', kind: 'star' },
  { left: '24%', top: '10%', size: 4, color: '#FFFDF5', sx: '-12px', sy: '-20px', sc: 1, rot: '0deg', dur: '760ms', delay: '240ms', kind: 'dot' },
  { left: '50%', top: '6%', size: 4, color: '#FFE070', sx: '0px', sy: '-26px', sc: 1, rot: '0deg', dur: '820ms', delay: '500ms', kind: 'dot' },
  { left: '78%', top: '12%', size: 3.5, color: '#FFFFFF', sx: '10px', sy: '-18px', sc: 1, rot: '0deg', dur: '740ms', delay: '280ms', kind: 'dot' }
];

/** GPU-friendly rising gold/white 4-point sparkles hovering above a gaining nav button. */
export function StatGlitterParticles() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[15] overflow-visible">
      {/* Subtle warm-gold top rim shimmer around the circular button */}
      <span
        className="stat-glitter-rim absolute -inset-[3px] rounded-full"
        style={{
          boxShadow: '0 0 12px 2px rgba(255, 224, 118, 0.72), inset 0 1px 0 rgba(255, 250, 220, 0.9)'
        }}
      />
      {SPARKLES.map((s, idx) => {
        const style = {
          left: s.left,
          top: s.top,
          width: `${s.size}px`,
          height: `${s.size}px`,
          '--sx': s.sx,
          '--sy': s.sy,
          '--sc': s.sc,
          '--rot': s.rot,
          '--dur': s.dur,
          '--delay': s.delay
        } as CSSProperties;

        if (s.kind === 'dot') {
          return (
            <span
              key={idx}
              className="stat-glitter-dot absolute rounded-full"
              style={{
                ...style,
                backgroundColor: s.color,
                boxShadow: `0 0 6px ${s.color}`
              }}
            />
          );
        }

        return (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            className="stat-sparkle-particle absolute"
            style={{
              ...style,
              filter: `drop-shadow(0 0 3px ${s.color})`
            }}
          >
            <path
              d="M12 1.5L14.3 9.7L22.5 12L14.3 14.3L12 22.5L9.7 14.3L1.5 12L9.7 9.7L12 1.5Z"
              fill={s.color}
            />
          </svg>
        );
      })}
    </div>
  );
}

interface StatPercentPillProps {
  percent: number;
  visible: boolean;
  isGlittering?: boolean;
}

/** Clean floating percentage text above a bottom nav liquid button (no pill background or dot). */
export function StatPercentPill({
  percent,
  visible,
  isGlittering = false
}: StatPercentPillProps) {
  return (
    <span
      aria-hidden={!visible}
      className={`pointer-events-none absolute bottom-[calc(100%+6px)] left-1/2 z-20 -translate-x-1/2 select-none whitespace-nowrap text-[13px] font-bold leading-none tabular-nums tracking-tight transition-all duration-200 ease-out ${
        visible
          ? isGlittering
            ? 'translate-y-0 scale-105 opacity-100'
            : 'translate-y-0 scale-100 opacity-100'
          : 'translate-y-2 scale-75 opacity-0'
      }`}
      style={{
        color: isGlittering ? '#FFF3B8' : '#FFFBF2',
        textShadow: isGlittering
          ? '0 1.5px 4px rgba(42, 24, 16, 0.78), 0 0 8px rgba(255, 224, 118, 0.85)'
          : '0 1.5px 4px rgba(42, 24, 16, 0.78), 0 0 2px rgba(42, 24, 16, 0.65)'
      }}
    >
      {percent}%
    </span>
  );
}

